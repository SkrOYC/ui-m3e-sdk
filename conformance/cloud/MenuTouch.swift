import UIKit
import XCTest

final class MenuTouch: XCTestCase {
    private let host = URL(string: "http://127.0.0.1:4183/")!

    private struct Target: Decodable {
        struct Viewport: Decodable {
            let width, height: CGFloat
        }

        let x, y, innerWidth, innerHeight, devicePixelRatio: CGFloat
        let expectedViewport: Viewport?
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

    @MainActor func testActivateSvelteLTR() async throws { try await exercise("svelte-ltr-tap") }
    @MainActor func testActivateSvelteRTL() async throws { try await exercise("svelte-rtl-tap") }
    @MainActor func testActivateReactLTR() async throws { try await exercise("react-ltr-tap") }
    @MainActor func testActivateReactRTL() async throws { try await exercise("react-rtl-tap") }
    @MainActor func testActivateWebLTR() async throws { try await exercise("web-ltr-tap") }
    @MainActor func testActivateWebRTL() async throws { try await exercise("web-rtl-tap") }

    @MainActor func testDragSvelteLTR() async throws { try await exercise("svelte-ltr-drag") }
    @MainActor func testDragSvelteRTL() async throws { try await exercise("svelte-rtl-drag") }
    @MainActor func testDragReactLTR() async throws { try await exercise("react-ltr-drag") }
    @MainActor func testDragReactRTL() async throws { try await exercise("react-rtl-drag") }
    @MainActor func testDragWebLTR() async throws { try await exercise("web-ltr-drag") }
    @MainActor func testDragWebRTL() async throws { try await exercise("web-rtl-drag") }

    @MainActor
    private func checkPilot(_ safari: XCUIApplication) async throws {
        let ready = try await poll("pilot", for: ["ready", "passed"], seconds: 45)
        if ready.phase == "passed" { return }
        let target = try XCTUnwrap(ready.target)
        let origin = safari.coordinate(withNormalizedOffset: .zero)
        let top = try await capture("pilot", "warm-up", target, safari)
        print("Menu pilot warm-up outside the control at \(Date())")
        origin.withOffset(CGVector(dx: target.x, dy: top + target.y + 100)).tap()
        let calibrated = try await capture("pilot", "control", target, safari)
        print("Menu pilot checking foreground click at \(Date())")
        origin.withOffset(CGVector(dx: target.x, dy: calibrated + target.y)).press(forDuration: 0.1)
        _ = try await poll("pilot", for: ["passed"])
    }

    @MainActor
    private func exercise(_ key: String) async throws {
        continueAfterFailure = false
        let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
        let opened = ContinuousClock.now
        print("Menu pilot opening \(key)")
        guard safari.wait(for: .runningForeground, timeout: 30) else {
            XCTFail("Simulator Safari is not in the foreground")
            throw URLError(.cannotConnectToHost)
        }
        try await checkPilot(safari)
        var request = URLRequest(url: host.appendingPathComponent(key).appendingPathComponent("select"))
        request.httpMethod = "POST"
        let (_, response) = try await URLSession.shared.data(for: request)
        guard (response as? HTTPURLResponse)?.statusCode == 204 else {
            XCTFail("Menu pilot rejected \(key)")
            throw URLError(.badServerResponse)
        }
        let ready = try await poll(key, for: ["ready"], seconds: 45)
        let target = try XCTUnwrap(ready.target)
        print("Menu pilot calibrating \(key) after \(opened.duration(to: ContinuousClock.now))")
        let top = try await capture(key, "before", target, safari)
        let origin = safari.coordinate(withNormalizedOffset: .zero)
        let start = origin.withOffset(CGVector(dx: target.x, dy: top + target.y))
        let end = origin.withOffset(CGVector(dx: target.x, dy: top + 5))
        let drag = key.hasSuffix("-drag")
        for attempt in 1...2 {
            let sent = ContinuousClock.now
            print("Menu pilot sending \(key) #\(attempt) at \(target.x), \(top + target.y)")
            if drag {
                start.press(forDuration: 0.05, thenDragTo: end, withVelocity: .fast, thenHoldForDuration: 0)
            } else {
                start.tap()
            }
            print("Menu pilot \(key) #\(attempt) returned after \(sent.duration(to: ContinuousClock.now))")
            let result = try await poll(key, for: drag && attempt == 1 ? ["observed", "again"] : ["observed"])
            if result.phase == "observed" { break }
        }
        _ = try await capture(key, "after", target, safari)
        _ = try await poll(key, for: ["passed"])
    }

    // Match the green gutter in sRGB. Only the fixture crop leaves the Simulator.
    private func viewportTop(_ screen: CGImage, _ scale: CGFloat) throws -> CGFloat? {
        let strip = try XCTUnwrap(screen.cropping(to: CGRect(x: 362 * scale, y: 0,
                                                           width: 28 * scale, height: CGFloat(screen.height))))
        let space = try XCTUnwrap(CGColorSpace(name: CGColorSpace.sRGB))
        let format = CGBitmapInfo.byteOrder32Big.rawValue | CGImageAlphaInfo.premultipliedLast.rawValue
        let context = try XCTUnwrap(CGContext(data: nil, width: strip.width, height: strip.height,
                                             bitsPerComponent: 8, bytesPerRow: strip.width * 4, space: space, bitmapInfo: format))
        context.draw(strip, in: CGRect(x: 0, y: 0, width: CGFloat(strip.width), height: CGFloat(strip.height)))
        let pixels = try XCTUnwrap(context.data).assumingMemoryBound(to: UInt8.self)
        defer { withExtendedLifetime(context) {} }
        func green(_ x: Int, _ y: Int) -> Bool {
            let i = (y * strip.width + x) * 4
            return pixels[i] < 20 && pixels[i + 1] > 235 && abs(Int(pixels[i + 2]) - 102) < 20
        }
        let rows = (0..<strip.height).filter { green(strip.width / 2, $0) }
        guard let first = rows.first, let last = rows.last,
              last - first + 1 == rows.count, abs(rows.count - Int(32 * scale)) <= 1 else { return nil }
        let columns = (0..<strip.width).filter { green($0, (first + last) / 2) }
        guard let left = columns.first, let right = columns.last,
              right - left + 1 == columns.count, abs(left - Int(2 * scale)) <= 1,
              abs(right + 1 - Int(26 * scale)) <= 1 else { return nil }
        return CGFloat(first) / scale - 40
    }

    @MainActor
    private func capture(_ key: String, _ phase: String, _ target: Target, _ safari: XCUIApplication) async throws -> CGFloat {
        for _ in 0..<10 {
            let screen = try XCTUnwrap(XCUIScreen.main.screenshot().image.cgImage)
            // Safari reports an integral CSS viewport even when the screen width is one pixel short.
            let scale = target.devicePixelRatio
            guard scale.isFinite, scale > 0, target.innerWidth > 0, target.innerHeight > 0,
                  (CGFloat(screen.width) / scale).rounded() == target.innerWidth else {
                XCTFail("Unexpected screen width \(screen.width) for \(target.innerWidth) CSS px at \(scale)x")
                throw URLError(.cannotDecodeContentData)
            }
            guard let top = try viewportTop(screen, scale), top >= 0,
                  top + target.innerHeight <= CGFloat(screen.height) / scale + 1 else {
                try await Task.sleep(nanoseconds: 200_000_000)
                continue
            }
            if key == "pilot" { return top }
            guard let viewport = target.expectedViewport,
                  viewport.width > 0, viewport.width <= target.innerWidth,
                  viewport.height > 0, viewport.height <= target.innerHeight else {
                throw URLError(.cannotDecodeContentData)
            }
            let bounds = CGRect(x: 0, y: (top * scale).rounded(),
                                width: viewport.width * scale, height: viewport.height * scale)
            guard CGRect(x: 0, y: 0, width: CGFloat(screen.width), height: CGFloat(screen.height)).contains(bounds) else {
                throw URLError(.cannotDecodeContentData)
            }
            let crop = try XCTUnwrap(screen.cropping(to: bounds))
            let png = try XCTUnwrap(UIImage(cgImage: crop).pngData())
            let url = try XCTUnwrap(URL(string: "\(host)\(key)/\(phase)?top=\(top)&scale=\(scale)&screenWidth=\(screen.width)"))
            var request = URLRequest(url: url)
            request.httpMethod = "POST"
            request.setValue("image/png", forHTTPHeaderField: "Content-Type")
            let (_, response) = try await URLSession.shared.upload(for: request, from: png)
            guard (response as? HTTPURLResponse)?.statusCode == 204 else {
                XCTFail("Fixture crop rejected for \(key) \(phase)")
                throw URLError(.badServerResponse)
            }
            return top
        }
        print("Menu pilot missing gutter on \(key) \(phase), alerts \(safari.alerts.count), sheets \(safari.sheets.count), web views \(safari.webViews.count)")
        XCTFail("Could not calibrate the Safari viewport")
        throw URLError(.cannotDecodeContentData)
    }
}
