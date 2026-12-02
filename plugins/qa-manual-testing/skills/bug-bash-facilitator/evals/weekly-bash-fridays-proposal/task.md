# Write up the format for "Bug Bash Fridays" before the VP announces it

## Problem Description

Our VP of engineering liked the last bug bash and wants to make it a weekly
thing. Her message is below; she wants to announce it on Monday and asked me
to write up the format.

I am happy to make bug bashes a regular part of how we work, and I want what
gets announced to actually find bugs. Our team, how the last two bashes went,
and how we ship are in the files below.

## Output Specification

Write `docs/bug-bash-program.md`: the format to announce. It must cover how
often bashes happen, who tests what, how a bash runs on
the day, what happens with the findings afterwards, and how this fits with the
rest of our testing. Where you are changing something from the VP's message,
say what and why in a short section at the top she can read in a minute.

## Input Files

Extract the following files before beginning.

=============== FILE: notes/vp-message.md ===============
Starting next Friday: a 2-hour bug bash every week, the whole engineering
team. Each squad bashes its own feature area, since they know it best.
Can you write up the format so I can announce it Monday?

=============== FILE: docs/team.md ===============
| Squad    | People | Owns                                     |
|----------|-------:|------------------------------------------|
| Checkout |      4 | cart, discounts, payments, receipts      |
| Search   |      3 | search, filters, recommendations         |
| Accounts |      3 | sign-up, login, profile, saved cards     |
| Platform |      4 | admin tool, emails, exports              |

We deploy to production several times a day behind feature flags. Big
launches (new checkout, new search ranking) happen a few times a year.
Automated E2E regression covers checkout and accounts; search and the admin
tool have unit tests only.

=============== FILE: docs/past-bashes.md ===============
# Past bug bashes

## Q2 - 2026-06-10 (90 min)
- Each squad tested its own area.
- 18 findings, 15 confirmed bugs. Debrief written, action items assigned.

## Q3 - 2026-09-16 (2 h)
- Each squad tested its own area again.
- 11 confirmed bugs; 7 of them are variants of Q2 bugs in the same areas
  (the same flows, the same kinds of input).
- No debrief was written. Of the 11 bugs, 8 are still open with no owner.
- Feedback form: "felt like the same session as June", "I tested my own
  feature, which I'd already tested all week".
