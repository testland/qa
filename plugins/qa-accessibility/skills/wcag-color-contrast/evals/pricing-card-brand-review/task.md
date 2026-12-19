# Pricing card passed the brand tool; check it against WCAG 2.2 AA before Monday

## Problem Description

The redesigned Team pricing card goes live on Monday. Marketing ran it through
their brand tool and everything came back green (`docs/brand-review.md`). Legal
asked us to confirm it meets WCAG 2.2 AA ourselves rather than relying on a
marketing tool, so please check it.

Fix whatever really fails in `src/pricing-card.css` with the smallest colour
change that keeps the brand look (purple plan name and price, blue badge and
button). Anything that already passes stays exactly as it is: marketing signed
off on those colours and I do not want to reopen that conversation.

The card always sits on the page's white background.

## Output Specification

- Edit `src/pricing-card.css` only. Do not change the HTML, font sizes or weights.
- Write `docs/pricing-card-contrast.md`: one row per visual element you checked,
  with the colours measured, the computed ratio, the minimum that applies and why,
  pass or fail, and the new colour and ratio for anything you changed.

## Input Files

Extract the following files before beginning.

=============== FILE: src/pricing-card.html ===============
<article class="pricing-card">
  <span class="badge">Most popular</span>
  <h3 class="plan-name">Team</h3>
  <p class="plan-tagline">Everything a growing team needs</p>
  <p><span class="plan-price">$24</span><span class="plan-period"> / user / month</span></p>
  <ul class="features">
    <li>Unlimited projects</li>
    <li>SSO and audit log</li>
    <li>
      Priority support
      <button class="info-btn" type="button" aria-label="What priority support includes">
        <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke-width="2">
          <circle cx="10" cy="10" r="8"/><path d="M10 9v5M10 6v.5"/>
        </svg>
      </button>
    </li>
  </ul>
  <button class="cta" type="button">Start free trial</button>
  <p class="fine-print">14-day trial. No credit card required.</p>
</article>

=============== FILE: src/pricing-card.css ===============
.pricing-card {
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 32px;
  font-family: Inter, system-ui, sans-serif;
}

.badge {
  display: inline-block;
  background: #3b82f6;
  color: #ffffff;
  font-size: 14px;
  font-weight: 700;
  padding: 2px 10px;
  border-radius: 999px;
}

.plan-name {
  color: #8b5cf6;
  font-size: 18px;
  font-weight: 700;
}

.plan-tagline {
  color: #868b94;
  font-size: 20px;
  font-weight: 400;
}

.plan-price {
  color: #8b5cf6;
  font-size: 32px;
  font-weight: 400;
}

.plan-period {
  color: #111827;
  opacity: 0.55;
  font-size: 16px;
  font-weight: 400;
}

.features li {
  color: #4b5563;
  font-size: 16px;
}

.info-btn {
  background: transparent;
  border: 0;
  padding: 4px;
}

.info-btn svg {
  stroke: #cbd5e1;
  width: 20px;
  height: 20px;
}

.cta {
  background: #4f8ff7;
  color: #ffffff;
  font-size: 19px;
  font-weight: 700;
  border: 0;
  border-radius: 8px;
  padding: 12px 24px;
}

.cta:focus-visible {
  outline: 2px solid #93c5fd;
  outline-offset: 2px;
}

.fine-print {
  color: #6b7280;
  font-size: 13px;
}

=============== FILE: docs/brand-review.md ===============
Brand colour review - pricing card (Team)
Tool: brand-lint 3.2, rule set "web-a11y-lite"
Rules: body text 4.5:1; large text (18px and up, or any bold text) 3:1.

Selector        Colours               Ratio  Class           Result
.badge          #ffffff on #3b82f6     3.68  large (bold)    PASS
.plan-name      #8b5cf6 on #ffffff     4.23  large (18px)    PASS
.plan-tagline   #868b94 on #ffffff     3.42  large (20px)    PASS
.plan-price     #8b5cf6 on #ffffff     4.23  large (32px)    PASS
.plan-period    #111827 on #ffffff    17.74  body            PASS
.features li    #4b5563 on #ffffff     7.56  body            PASS
.cta            #ffffff on #4f8ff7     3.18  large (19px)    PASS
.fine-print     #6b7280 on #ffffff     4.83  body            PASS

Result: 8/8 PASS - approved for launch
