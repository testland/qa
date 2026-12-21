create table orgs (id int primary key, name text not null);
create table customers (
  id int primary key,
  org_id int not null references orgs (id),
  name text not null,
  email text not null
);
create table tickets (
  id int primary key,
  org_id int not null references orgs (id),
  customer_id int not null references customers (id),
  subject text not null,
  status text not null default 'open'
);
