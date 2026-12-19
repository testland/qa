import XCTest

final class PurchaseFlowTests: XCTestCase {

    override func setUpWithError() throws {
        continueAfterFailure = false
    }

    func testGuestCanReachPayment() throws {
        let app = XCUIApplication()
        app.launchArguments = ["-uitest-seed-bag"]
        app.launch()

        app.tabBars.buttons["Bag"].tap()
        app.buttons["checkout-button"].tap()
        XCTAssertTrue(app.buttons["pay-button"].waitForExistence(timeout: 5))
        XCTAssertTrue(app.buttons["pay-button"].isHittable)
    }
}
