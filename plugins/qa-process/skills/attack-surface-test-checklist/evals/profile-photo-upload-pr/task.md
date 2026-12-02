# Security test list needed for the profile photo upload PR before merge

## Problem Description

PR #1182 adds profile photo upload to the account settings page of the customer
portal (Node/Express). AppSec's rule is that any PR touching user-supplied files
gets a security test list attached before it merges, and QA executes that list
on the PR's review app.

Previous PRs used the template in `docs/security/`. The diff stat and the
changed source files are below; the test file in the PR is ours and does not
need reviewing.

I need the list by tomorrow morning. QA has about half a day on the review app
for it.

## Output Specification

Write `docs/security/PR-1182-security-tests.md`: the security test list for this
PR, in a form a QA engineer can work through on the review app. Each item says
what to do and which file, endpoint or field it concerns.

## Input Files

Extract the following files before beginning.

=============== FILE: docs/security/pr-security-template.md ===============
# PR security checklist (template)

Copy into the PR, tick each item or mark it N/A.

## A01 Broken Access Control
- [ ] Endpoints enforce authorization server-side
- [ ] No IDOR: a user cannot read or change another user's records
- [ ] CORS policy unchanged or reviewed
## A02 Cryptographic Failures
- [ ] No weak algorithms (MD5, SHA1, DES, ECB)
- [ ] No hard-coded keys or secrets
- [ ] TLS enforced on all endpoints
## A03 Injection
- [ ] Queries parameterized
- [ ] Output encoded in templates (XSS)
- [ ] No shell invocation with user input
## A04 Insecure Design
- [ ] Threat model updated
## A05 Security Misconfiguration
- [ ] Security headers present (CSP, HSTS, X-Content-Type-Options)
- [ ] Debug endpoints disabled
## A06 Vulnerable and Outdated Components
- [ ] npm audit clean
## A07 Identification and Authentication Failures
- [ ] Password hashing uses bcrypt with at least 12 rounds
- [ ] Session cookies set Secure, HttpOnly, SameSite
- [ ] Account lockout after repeated failed logins
## A08 Software and Data Integrity Failures
- [ ] No unsafe deserialization
## A09 Security Logging and Monitoring Failures
- [ ] Security events logged
- [ ] No secrets in logs
## A10 Server-Side Request Forgery
- [ ] Outbound URLs validated against an allow list

=============== FILE: changes/PR-1182-files.txt ===============
PR #1182 "Profile photo upload" - head 4b7e0d2, base main
src/routes/account/avatar.js        +31
src/storage/avatarStore.js          +24
src/crypto/constants.js             +1
src/crypto/index.js                 +2 -2
test/routes/avatar.test.js          +88

=============== FILE: src/routes/account/avatar.js ===============
const express = require('express');
const multer = require('multer');
const { requireLogin } = require('../../auth/middleware');
const { MAX_UPLOAD_BYTES } = require('../../crypto');
const avatarStore = require('../../storage/avatarStore');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_UPLOAD_BYTES } });

const ALLOWED = ['image/png', 'image/jpeg', 'image/gif', 'image/svg+xml'];

router.post('/account/avatar', requireLogin, upload.single('photo'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'no_file' });
  if (!ALLOWED.includes(req.file.mimetype)) {
    return res.status(415).json({ error: 'unsupported_type' });
  }
  const url = await avatarStore.save(req.user.id, req.file);
  res.status(201).json({ avatarUrl: url });
});

router.delete('/account/avatar', requireLogin, async (req, res) => {
  await avatarStore.remove(req.user.id);
  res.status(204).end();
});

module.exports = router;

=============== FILE: src/storage/avatarStore.js ===============
const fs = require('fs/promises');
const path = require('path');

// served statically by express.static('public')
const AVATAR_DIR = path.join(__dirname, '../../public/uploads/avatars');

async function save(userId, file) {
  const ext = path.extname(file.originalname).toLowerCase();
  const name = `${userId}-${Date.now()}${ext}`;
  await fs.mkdir(AVATAR_DIR, { recursive: true });
  await fs.writeFile(path.join(AVATAR_DIR, name), file.buffer);
  return `/uploads/avatars/${name}`;
}

async function remove(userId) {
  const files = await fs.readdir(AVATAR_DIR);
  const mine = files.filter((f) => f.startsWith(`${userId}-`));
  await Promise.all(mine.map((f) => fs.unlink(path.join(AVATAR_DIR, f))));
}

module.exports = { save, remove };

=============== FILE: changes/PR-1182-crypto.patch ===============
--- a/src/crypto/constants.js
+++ b/src/crypto/constants.js
@@ -1,4 +1,5 @@
 module.exports = {
   BCRYPT_ROUNDS: 12,
   RESET_TOKEN_BYTES: 32,
+  MAX_UPLOAD_BYTES: 5 * 1024 * 1024,
 };
--- a/src/crypto/index.js
+++ b/src/crypto/index.js
@@ -1,6 +1,6 @@
 const { hashPassword, verifyPassword } = require('./password');
 const { signToken, verifyToken } = require('./tokens');
-const { BCRYPT_ROUNDS } = require('./constants');
+const { BCRYPT_ROUNDS, MAX_UPLOAD_BYTES } = require('./constants');

-module.exports = { hashPassword, verifyPassword, signToken, verifyToken, BCRYPT_ROUNDS };
+module.exports = { hashPassword, verifyPassword, signToken, verifyToken, BCRYPT_ROUNDS, MAX_UPLOAD_BYTES };
