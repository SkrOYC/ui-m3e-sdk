import UIKit
import XCTest

final class MenuTouch: XCTestCase {
    private let host = URL(string: "http://127.0.0.1:4183/")!

    private struct Target: Decodable {
        let x, y, innerWidth, innerHeight, devicePixelRatio: CGFloat
    }

    private struct Status: Decodable {
        let phase: String
        let target: Target?
    }

    private func poll(_ key: String, for phases: [String], seconds: TimeInterval = 10) async throws -> Status {
        let url = host.appendingPathComponent(key).appendingPathComponent("status")
        let deadline = Date().addingTimeInterval(seconds)
        repeat {
            let (data, _) = try await URLSession.shared.data(from: url)
            let status = try JSONDecoder().decode(Status.self, from: data)
            if phases.contains(status.phase) { return status }
            if status.phase == "failed" {
                XCTFail("Menu observation failed for \(key)")
                throw URLError(.badServerResponse)
            }
            try await Task.sleep(nanoseconds: 80_000_000)
        } while Date() < deadline
        XCTFail("Timed out waiting for \(phases) on \(key)")
        throw URLError(.timedOut)
    }

    @MainActor
    func testSafari() async throws {
        continueAfterFailure = false
        let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
        for adapter in ["svelte", "react", "web"] {
            for direction in ["ltr", "rtl"] {
                for gesture in ["drag", "tap"] {
                    let key = "\(adapter)-\(direction)-\(gesture)"
                    print("Menu pilot opening \(key)")
                    safari.open(host.appendingPathComponent(key))
                    XCTAssertTrue(safari.wait(for: .runningForeground, timeout: 30), "Safari launch failed")
                    let ready = try await poll(key, for: ["ready"], seconds: 45)
                    let target = try XCTUnwrap(ready.target)
                    print("Menu pilot calibrating \(key)")
                    let top = try await capture(key, "before", target, safari)
                    let origin = safari.coordinate(withNormalizedOffset: .zero)
                    let start = origin.withOffset(CGVector(dx: target.x, dy: top + target.y))
                    let end = origin.withOffset(CGVector(dx: target.x, dy: top + 5))
                    print("Menu pilot sending \(key) at \(target.x), \(top + target.y)")
                    if gesture == "drag" {
                        start.press(forDuration: 0.05, thenDragTo: end)
                    } else {
                        start.tap()
                    }
                    let result = try await poll(key, for: ["observed", "again"])
                    if result.phase == "again" {
                        XCTAssertEqual(gesture, "drag")
                        print("Menu pilot sending a second drag for \(key)")
                        start.press(forDuration: 0.05, thenDragTo: end)
                        _ = try await poll(key, for: ["observed"])
                    }
                    _ = try await capture(key, "after", target, safari)
                    _ = try await poll(key, for: ["passed"])
                }
            }
        }
    }

    // Match the green gutter in sRGB. Only the fixture crop leaves the Simulator.
    private func viewportTop(_ screen: CGImage, _ scale: CGFloat) throws -> CGFloat? {
        let column = try XCTUnwrap(screen.cropping(to: CGRect(x: 376 * scale, y: 0,
                                                            width: 1, height: CGFloat(screen.height))))
        let space = try XCTUnwrap(CGColorSpace(name: CGColorSpace.sRGB))
        let format = CGBitmapInfo.byteOrder32Big.rawValue | CGImageAlphaInfo.premultipliedLast.rawValue
        let context = try XCTUnwrap(CGContext(data: nil, width: 1, height: column.height,
                                             bitsPerComponent: 8, bytesPerRow: 4, space: space, bitmapInfo: format))
        context.draw(column, in: CGRect(x: 0, y: 0, width: 1, height: CGFloat(column.height)))
        let pixels = try XCTUnwrap(context.data).assumingMemoryBound(to: UInt8.self)
        defer { withExtendedLifetime(context) {} }
        let rows = (0..<column.height).filter { row in
            let i = row * 4
            return pixels[i] < 20 && pixels[i + 1] > 235 && abs(Int(pixels[i + 2]) - 102) < 20
        }
        guard let first = rows.first, let last = rows.last,
              last - first + 1 == rows.count, abs(rows.count - Int(32 * scale)) <= 1 else { return nil }
        return CGFloat(first) / scale - 40
    }

    @MainActor
    private func capture(_ key: String, _ phase: String, _ target: Target, _ safari: XCUIApplication) async throws -> CGFloat {
        for _ in 0..<10 {
            let screen = try XCTUnwrap(XCUIScreen.main.screenshot().image.cgImage)
            let scale = CGFloat(screen.width) / target.innerWidth
            XCTAssertEqual(scale, target.devicePixelRatio, accuracy: 0.001)
            guard let top = try viewportTop(screen, scale), top >= 0,
                  top + target.innerHeight <= CGFloat(screen.height) / scale + 1 else {
                try await Task.sleep(nanoseconds: 200_000_000)
                continue
            }
            let drag = key.hasSuffix("-drag")
            let bounds = CGRect(x: 0, y: (top * scale).rounded(),
                                width: (drag ? 280 : 360) * scale, height: (drag ? 280 : 600) * scale)
            XCTAssertTrue(CGRect(x: 0, y: 0, width: CGFloat(screen.width), height: CGFloat(screen.height)).contains(bounds))
            let crop = try XCTUnwrap(screen.cropping(to: bounds))
            let png = try XCTUnwrap(UIImage(cgImage: crop).pngData())
            let url = try XCTUnwrap(URL(string: "\(host)\(key)/\(phase)?top=\(top)&scale=\(scale)"))
            var request = URLRequest(url: url)
            request.httpMethod = "POST"
            request.setValue("image/png", forHTTPHeaderField: "Content-Type")
            let (_, response) = try await URLSession.shared.upload(for: request, from: png)
            XCTAssertEqual((response as? HTTPURLResponse)?.statusCode, 204, "Fixture crop rejected")
            return top
        }
        print("Menu pilot missing gutter on \(key) \(phase), alerts \(safari.alerts.count), sheets \(safari.sheets.count), web views \(safari.webViews.count)")
        XCTFail("Could not calibrate the Safari viewport")
        throw URLError(.cannotDecodeContentData)
    }
}
