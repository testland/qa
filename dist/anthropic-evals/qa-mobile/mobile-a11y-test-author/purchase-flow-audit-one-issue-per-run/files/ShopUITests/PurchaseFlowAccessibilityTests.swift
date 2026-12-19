import XCTest

final class PurchaseFlowAccessibilityTests: XCTestCase {

    override func setUpWithError() throws {
        // Put setup code here. This method is called before the invocation of each test method in the class.

        // In UI tests it is usually best to stop immediately when a failure occurs.
        continueAfterFailure = false
    }

    func testPurchaseFlowAccessibility() throws {
        let app = XCUIApplication()
        app.launch()

        try app.performAccessibilityAudit()

        app.tabBars.buttons["Bag"].tap()
        XCTAssertTrue(app.staticTexts["bag-title"].waitForExistence(timeout: 5))

        app.buttons["checkout-button"].tap()
        XCTAssertTrue(app.buttons["pay-button"].waitForExistence(timeout: 5))
    }
}
