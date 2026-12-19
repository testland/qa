insert into orgs (id, name) values (1, 'Acme'), (2, 'Globex');
insert into agents (id, org_id, name) values
  (11, 1, 'Ines'), (12, 1, 'Tomas'), (21, 2, 'Wen');
insert into tickets (id, org_id, subject, status, assignee_id) values
  (1001, 1, 'Login fails', 'open', 11),
  (1002, 1, 'Export is slow', 'open', 12),
  (2001, 2, 'Invoice wrong', 'open', 21);
