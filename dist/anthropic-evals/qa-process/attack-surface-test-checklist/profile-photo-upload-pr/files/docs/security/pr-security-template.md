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
