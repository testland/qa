# INSIGHTS-1187 - chart shows axes but no bars

Built by the customer: Bar, X = order_date by Month, Y = customer_id,
aggregate "Distinct count", colour by region, display "Stacked".

Expected one bar per month showing the number of distinct customers.
Actual: month labels on the x axis, an empty plot area, no error shown.

Browser console on the report page:

    WARN Invalid aggregation operator "distinct-count".

Release commit CI: `npm run test:ci` 60 passed, 0 failed.
