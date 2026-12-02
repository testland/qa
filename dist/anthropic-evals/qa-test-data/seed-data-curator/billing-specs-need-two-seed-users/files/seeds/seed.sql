-- E2E seed. Loaded by CI with psql before the Playwright run.
INSERT INTO users (id, email, name, role, tier, status) VALUES (1, 'admin-free@example.com', 'Elif Moreau', 'admin', 'free', 'active');
INSERT INTO users (id, email, name, role, tier, status) VALUES (2, 'admin-starter@example.com', 'Gus Silva', 'admin', 'starter', 'active');
INSERT INTO users (id, email, name, role, tier, status) VALUES (3, 'admin-pro@example.com', 'Ben Tanaka', 'admin', 'pro', 'active');
INSERT INTO users (id, email, name, role, tier, status) VALUES (4, 'admin-enterprise@example.com', 'Chloe Tanaka', 'admin', 'enterprise', 'active');
INSERT INTO users (id, email, name, role, tier, status) VALUES (5, 'manager-free@example.com', 'Gus Moreau', 'manager', 'free', 'active');
INSERT INTO users (id, email, name, role, tier, status) VALUES (6, 'manager-starter@example.com', 'Ben Novak', 'manager', 'starter', 'active');
INSERT INTO users (id, email, name, role, tier, status) VALUES (7, 'manager-pro@example.com', 'Femi Lindqvist', 'manager', 'pro', 'active');
INSERT INTO users (id, email, name, role, tier, status) VALUES (8, 'manager-enterprise@example.com', 'Ben Tanaka', 'manager', 'enterprise', 'active');
INSERT INTO users (id, email, name, role, tier, status) VALUES (9, 'member-free@example.com', 'Femi Tanaka', 'member', 'free', 'active');
INSERT INTO users (id, email, name, role, tier, status) VALUES (10, 'member-starter@example.com', 'Ana Moreau', 'member', 'starter', 'active');
INSERT INTO users (id, email, name, role, tier, status) VALUES (11, 'member-pro@example.com', 'Gus Okafor', 'member', 'pro', 'active');
INSERT INTO users (id, email, name, role, tier, status) VALUES (12, 'member-enterprise@example.com', 'Elif Okafor', 'member', 'enterprise', 'active');
INSERT INTO users (id, email, name, role, tier, status) VALUES (13, 'readonly-free@example.com', 'Chloe Okafor', 'read_only', 'free', 'active');
INSERT INTO users (id, email, name, role, tier, status) VALUES (14, 'readonly-starter@example.com', 'Ben Silva', 'read_only', 'starter', 'active');
INSERT INTO users (id, email, name, role, tier, status) VALUES (15, 'readonly-pro@example.com', 'Elif Okafor', 'read_only', 'pro', 'active');
INSERT INTO users (id, email, name, role, tier, status) VALUES (16, 'readonly-enterprise@example.com', 'Ben Novak', 'read_only', 'enterprise', 'active');
INSERT INTO users (id, email, name, role, tier, status, auth_provider) VALUES (17, 'sso-legacy@example.com', 'Ines Varga', 'member', 'enterprise', 'active', 'saml');
