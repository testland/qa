# We have budget for five new tests before the freeze - where do they go?

## Problem Description

Release freeze is in two weeks. The team can write five new tests this sprint
and no more. PR #812 (billing-admin permissions and refund error handling)
merges before the freeze.

Our engineering manager's proposal, from the planning thread:

> The two worst files in the coverage report are `src/legacy/fax-gateway.js`
> (9%) and `src/legacy/csv-export.js` (12%). Let's put all five tests there and
> get them out of the red.

Before we commit to that, we'd like a recommendation from the data. The
`reports/` folder has everything our CI already exports: per-file coverage, the
uncovered branches, function complexity from our complexity tool, commit counts
per file over the last 90 days, and the files PR #812 touches. Where a line
lives in a React component, our tests for those today are Playwright E2E specs;
we also have Jest for plain modules and a supertest-based API suite.

## Output Specification

Write `TEST-TARGETS.md`: the five tests you recommend, in priority order, each
naming the file and line of the branch it covers, the kind of test to write,
and why it made the list. Then say briefly what you left out and why, including
a direct answer to the manager's proposal.

## Input Files

Extract the following files before beginning.

=============== FILE: reports/file-coverage.csv ===============
path,line_pct,uncovered_lines
src/auth/permissions.js,81.0,8
src/pricing/discounts.js,74.5,26
src/checkout/totals.js,88.2,6
src/api/refunds.js,79.4,14
src/services/inventory.js,85.0,9
src/components/CheckoutSummary.jsx,83.3,7
src/utils/format.js,92.0,2
src/legacy/csv-export.js,12.0,46
src/legacy/fax-gateway.js,9.0,120

=============== FILE: reports/uncovered-branches.csv ===============
path,line,condition,arms_uncovered,arms_total
src/auth/permissions.js,48,"if (role === 'billing_admin' && !org.ssoEnforced)",1,2
src/pricing/discounts.js,88,"switch (code.type) case 'BOGO'",1,5
src/pricing/discounts.js,121,"if (stacked && code.exclusive)",1,2
src/checkout/totals.js,40,"if (line.currency !== cart.currency)",1,2
src/api/refunds.js,131,"catch (err) /* gateway timeout */",1,2
src/services/inventory.js,64,"if (reserved > onHand)",1,2
src/components/CheckoutSummary.jsx,72,"if (cart.giftCards.length > 1)",1,2
src/utils/format.js,12,"if (locale === 'de-CH')",1,2
src/legacy/csv-export.js,30,"if (opts.delimiter === ';')",1,2
src/legacy/csv-export.js,57,"if (row.notes)",1,2
src/legacy/fax-gateway.js,22,"if (resp.code === 'BUSY')",1,2
src/legacy/fax-gateway.js,80,"if (pages > 20)",1,2

=============== FILE: reports/complexity.csv ===============
path,function,start_line,end_line,cyclomatic
src/auth/permissions.js,canManageBilling,30,74,14
src/pricing/discounts.js,applyDiscounts,70,140,17
src/checkout/totals.js,lineTotal,25,60,10
src/api/refunds.js,issueRefund,95,150,11
src/services/inventory.js,reserve,50,80,8
src/components/CheckoutSummary.jsx,CheckoutSummary,40,110,9
src/utils/format.js,formatMoney,5,20,3
src/legacy/csv-export.js,exportOrders,10,90,3
src/legacy/fax-gateway.js,sendFax,10,140,4

=============== FILE: reports/churn-90d.txt ===============
# git log --since='90 days ago' --name-only --format= -- src | sort | uniq -c | sort -rn
     22 src/pricing/discounts.js
     19 src/auth/permissions.js
     15 src/components/CheckoutSummary.jsx
     12 src/api/refunds.js
      9 src/services/inventory.js
      8 src/checkout/totals.js
      1 src/utils/format.js

=============== FILE: reports/pr-812-files.txt ===============
src/auth/permissions.js
src/api/refunds.js
src/components/CheckoutSummary.jsx
test/auth/permissions.test.js
