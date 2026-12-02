'use strict';

// Public handles: shown next to every comment, in @mentions, and on the
// staff badge list. Product decision (2025): handles may use letters from
// any script so customers can sign up in their own language.
const HANDLE_PATTERN = /^[\p{L}\p{N}_.-]{3,30}$/u;

// Handles nobody outside the company may register.
const RESERVED = new Set([
  'admin', 'administrator', 'root', 'support', 'security',
  'billing', 'staff', 'moderator', 'system',
]);

function validateUsername(input) {
  if (typeof input !== 'string') {
    return { ok: false, code: 'NOT_A_STRING' };
  }
  const handle = input.trim();
  if (!HANDLE_PATTERN.test(handle)) {
    return { ok: false, code: 'BAD_FORMAT' };
  }
  if (RESERVED.has(handle.toLowerCase())) {
    return { ok: false, code: 'RESERVED' };
  }
  return { ok: true, code: null, handle };
}

module.exports = { validateUsername, RESERVED };
