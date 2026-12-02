'use strict';

const { Client } = require('pg');
const { runMigrations } = require('../../db/migrate');

// Creates a throwaway schema, migrates it, and hands back a client bound to it.
async function openTestDb() {
  const client = new Client({ connectionString: process.env.TEST_DATABASE_URL });
  await client.connect();
  const schema = `t_${process.pid}_${Date.now()}`;
  await client.query(`CREATE SCHEMA ${schema}`);
  await client.query(`SET search_path TO ${schema}`);
  await runMigrations(client);
  client.drop = async () => {
    await client.query(`DROP SCHEMA ${schema} CASCADE`);
    await client.end();
  };
  return client;
}

module.exports = { openTestDb };
