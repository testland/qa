'use strict';

// Help tooltips on the billing form. `trigger` is the (?) button, `tip` is the
// tooltip element rendered right after it.
const AUTO_HIDE_MS = 4000;

function attachTooltip(trigger, tip, { autoHideMs = AUTO_HIDE_MS } = {}) {
  let timer = null;

  trigger.setAttribute('aria-describedby', tip.id);
  tip.setAttribute('role', 'tooltip');
  tip.hidden = true;

  function show() {
    tip.hidden = false;
    clearTimeout(timer);
    timer = setTimeout(hide, autoHideMs);
  }

  function hide() {
    clearTimeout(timer);
    tip.hidden = true;
  }

  trigger.addEventListener('mouseenter', show);
  trigger.addEventListener('mouseleave', hide);
  trigger.addEventListener('focus', show);
  trigger.addEventListener('blur', hide);

  return { show, hide };
}

module.exports = { attachTooltip, AUTO_HIDE_MS };
