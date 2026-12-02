'use strict';

const { Pool } = require('pg');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

// Claims queued jobs once a second. Any database error is fatal: in
// production the orchestrator restarts the worker.
setInterval(async () => {
  try {
    const { rows } = await pool.query(
      "UPDATE jobs SET status = 'running' WHERE id IN (SELECT id FROM jobs WHERE status = 'queued' ORDER BY id LIMIT 10 FOR UPDATE SKIP LOCKED) RETURNING id",
    );
    for (const row of rows) console.log(`claimed job ${row.id}`);
  } catch (err) {
    console.error(`error: ${err.message}`);
    process.exit(1);
  }
}, 1000);
