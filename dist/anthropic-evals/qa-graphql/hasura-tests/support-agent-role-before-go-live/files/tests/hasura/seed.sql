insert into orgs (id, name) values (1, 'Acme'), (2, 'Globex');
insert into customers (id, org_id, name, email, phone) values
  (101, 1, 'Ana Ruiz', 'ana@example.test', '+1-555-0101'),
  (201, 2, 'Bo Chen', 'bo@example.test', '+1-555-0201');
insert into agents (id, org_id, name) values (11, 1, 'Agent Acme'), (21, 2, 'Agent Globex');
insert into tickets (id, org_id, customer_id, subject, status, priority) values
  (1001, 1, 101, 'Login fails', 'open', 'high'),
  (2001, 2, 201, 'Invoice wrong', 'open', 'low');
insert into ticket_comments (id, ticket_id, author_id, body, internal) values
  (5001, 1001, 11, 'Looking into it', false),
  (5002, 2001, 21, 'Customer is VIP', true);
