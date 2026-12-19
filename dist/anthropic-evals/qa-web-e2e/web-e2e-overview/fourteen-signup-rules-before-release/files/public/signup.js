// validate.esm.js is built from src/signup/validate.js by `npm run build`
import { validateSignup } from '../src/signup/validate.esm.js';

const MESSAGES = {
  EMAIL_REQUIRED: 'Enter your email address', EMAIL_INVALID: 'Enter a valid email address',
  PASSWORD_TOO_SHORT: 'Use at least 12 characters', TERMS_REQUIRED: 'Accept the terms to continue',
};

document.querySelector('#signup').addEventListener('submit', (event) => {
  const data = Object.fromEntries(new FormData(event.target));
  const { ok, errors } = validateSignup({ ...data, termsAccepted: data.terms === 'on' });
  document.querySelectorAll('[data-error-for]').forEach((el) => { el.textContent = ''; });
  for (const [field, code] of Object.entries(errors)) {
    document.querySelector(`[data-error-for="${field}"]`).textContent = MESSAGES[code] ?? code;
  }
  if (!ok) event.preventDefault();
});
