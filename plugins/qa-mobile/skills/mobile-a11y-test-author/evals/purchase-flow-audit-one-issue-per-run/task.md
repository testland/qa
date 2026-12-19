# Accessibility audit drips out one finding per sprint and never looks past Home

## Problem Description

We added an automated accessibility audit to the iOS UI tests in September. The
accessibility team's log is in `docs/a11y-triage-log.md`. Every nightly run that
fails reports a single finding on the Home screen; we fix it, and the next run
reports another single finding on Home. Three sprints in a row.

Meanwhile a VoiceOver user reported that the Pay button on Checkout is read out as
just "button", and the audit has never said a word about the Bag or Checkout
screens.

The accessibility team wants one nightly run to give them the complete list of
problems across Home, Bag and Checkout so they can plan the work in one go. There
is one finding they have already reviewed and accepted: the grey "Secured
checkout" caption under the Pay button is decorative and its contrast stays as it
is. It must not fail the run; any other problem on Checkout, contrast included,
must.

The app's minimum deployment target is iOS 17.

## Output Specification

- Update `ShopUITests/PurchaseFlowAccessibilityTests.swift` so a single run reports
  every audit finding on Home, Bag and Checkout, except the accepted caption.
- Add a regression test for the Pay button's VoiceOver label. The app sets the
  button's accessibility identifier to `pay-button`; assume the fix gives it the
  label "Pay now".
- Leave `ShopUITests/PurchaseFlowTests.swift` behaving as it does today unless you
  have a reason to change it, and say why if you do.

## Input Files

Extract the following files before beginning.

=============== FILE: ShopUITests/PurchaseFlowAccessibilityTests.swift ===============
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

=============== FILE: ShopUITests/PurchaseFlowTests.swift ===============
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

=============== FILE: docs/a11y-triage-log.md ===============
# Accessibility triage log - iOS

| Sprint | Nightly result                    | Screen | Finding                                   | Status |
|--------|-----------------------------------|--------|-------------------------------------------|--------|
| 41     | 1 failure in PurchaseFlowAccessibilityTests | Home   | Promo banner text contrast                | Fixed  |
| 42     | 1 failure in PurchaseFlowAccessibilityTests | Home   | Heart button has no description           | Fixed  |
| 43     | 1 failure in PurchaseFlowAccessibilityTests | Home   | Title clipped at largest Dynamic Type     | Fixed  |
| 43     | (support ticket)                  | Checkout | VoiceOver reads Pay button as "button"  | Open   |

Accepted, no fix planned: Checkout - "Secured checkout" caption contrast
(accessibility identifier `secured-caption`, label "Secured checkout").

The Bag and Checkout screens have never appeared in a nightly failure.
