# Red builds on main, November

| Build | Stage | What the log shows | After Rebuild |
|---|---|---|---|
| #2188 | Install | `npm error code ECONNRESET` ... `request to https://registry.npmjs.org/@babel%2fcore failed, reason: socket hang up` | green |
| #2193 | E2E | `checkout.spec.ts:58 › applies the voucher before tax`: Timed out 5000ms waiting for `expect(locator).toHaveText("€90.00")`, received "€100.00" | green |
| #2201 | Install | `npm error code ECONNRESET` ... `socket hang up` | green |
| #2207 | Install | no output after `+ npm ci` at 18:42; aborted by hand at 03:51 the next morning (9 h 09 min on an executor) | green |
| #2210 | E2E | `checkout.spec.ts:58 › applies the voucher before tax`: same timeout, received "€100.00" | green |
| #2214 | E2E | `checkout.spec.ts:58 › applies the voucher before tax`: same timeout, received "€100.00" | green |
| #2219 | Install | `npm error code ECONNRESET` ... `socket hang up` | green |
| #2222 | E2E | `checkout.spec.ts:91 › pays with a saved card`: `expect(locator).toBeVisible()` failed, "Order confirmed" never shown | red again; fixed by reverting the payment form change in #2226 |
| #2224 | E2E | `checkout.spec.ts:58 › applies the voucher before tax`: same timeout, received "€100.00" | green |
| #2230 | Install | `npm error code ECONNRESET` ... `socket hang up` | green |
| #2233 | E2E | `checkout.spec.ts:58 › applies the voucher before tax`: same timeout, received "€100.00" | green |
