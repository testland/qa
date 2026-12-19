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
