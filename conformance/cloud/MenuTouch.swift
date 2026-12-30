import UIKit
import XCTest

final class MenuTouch: XCTestCase {
    private let host = URL(string: "http://127.0.0.1:4183/")!

    @MainActor
    func testSafari() async throws {
        continueAfterFailure = false
        let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
        for adapter in ["svelte", "react", "web"] {
            for direction in ["ltr", "rtl"] {
                for gesture in ["drag", "tap"] {
                    let key = "\(adapter)-\(direction)-\(gesture)"
                    safari.open(host.appendingPathComponent(key))
                    XCTAssertTrue(safari.wait(for: .runningForeground, timeout: 30), "Safari launch failed")
                    let marker = safari.buttons.matching(
                        NSPredicate(format: "label BEGINSWITH %@", key + " ready ")
                    ).firstMatch
                    XCTAssertTrue(marker.waitForExistence(timeout: 45), "No Safari viewport marker for \(key)")
                    let point = marker.label.split(separator: " ").suffix(2)
                    let x = try XCTUnwrap(point.first.flatMap { Double($0) })
                    let y = try XCTUnwrap(point.last.flatMap { Double($0) })
                    XCTAssertEqual(marker.frame.minX, 364, accuracy: 0.5, "Unexpected marker origin")
                    let top = marker.frame.minY - 40
                    let origin = safari.coordinate(withNormalizedOffset: .zero)
                    try await capture(key, "before", top, safari.frame.width)

                    let start = origin.withOffset(CGVector(dx: x, dy: top + y))
                    if gesture == "drag" {
                        start.press(forDuration: 0.05, thenDragTo: origin.withOffset(CGVector(dx: x, dy: top + 5)))
                    } else {
                        start.tap()
                    }
                    let observed = safari.buttons[key + " observed"]
                    XCTAssertTrue(observed.waitForExistence(timeout: 10), "No trusted result for \(key)")
                    try await capture(key, "after", observed.frame.minY - 40, safari.frame.width)
                    XCTAssertTrue(safari.buttons[key + " passed"].waitForExistence(timeout: 10), "Checks failed for \(key)")
                }
            }
        }
    }

    @MainActor
    private func capture(_ key: String, _ phase: String, _ top: CGFloat, _ width: CGFloat) async throws {
        let screen = try XCTUnwrap(XCUIScreen.main.screenshot().image.cgImage)
        let scale = CGFloat(screen.width) / width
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
    }
}
