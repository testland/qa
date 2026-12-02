# INC-415 (draft): checkout 500s for coupons without an expiry date

**What happened.** On 2026-11-18 the admin tool started letting marketing
create coupons with no expiry date. From 2026-11-19T07:30Z every checkout using
one of them returned 500 (TypeError: Cannot read properties of null (reading
'getTime')). Fixed 2026-11-20T13:10Z in 2ad81fe. About 2,300 failed checkouts
from about 640 customers.

**Why.** Ravi didn't handle null when he wrote applyCoupon, and code review
didn't catch it. Our E2E checkout test only uses WELCOME10, which has an
expiry date.

**Action items**
1. QA: add an E2E checkout test that uses a no-expiry coupon.
2. Ops: Datadog alert on 5xx rate for POST /checkout.
3. Dev: add unit tests for coupons.
4. Everyone: be more careful with nulls; add a null-handling item to the code
   review checklist.
