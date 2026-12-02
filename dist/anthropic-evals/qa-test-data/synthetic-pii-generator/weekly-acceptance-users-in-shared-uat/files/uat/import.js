'use strict';

const fs = require('node:fs');
const path = require('node:path');

async function main() {
  const users = JSON.parse(fs.readFileSync(path.join(__dirname, 'users.json'), 'utf8'));
  const res = await fetch(`${process.env.UAT_URL}/admin/import/users`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env.UAT_ADMIN_TOKEN}` },
    body: JSON.stringify(users),
  });
  console.log(res.status, await res.text());
}

main();
