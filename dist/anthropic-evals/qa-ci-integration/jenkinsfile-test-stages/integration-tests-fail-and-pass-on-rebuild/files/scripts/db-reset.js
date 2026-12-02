// Rolls back every migration in QA_DB_URL (dropping all tables), migrates to
// the latest schema and loads the seed data the integration tests expect.
const { execSync } = require('node:child_process');

for (const cmd of [
  'npx knex migrate:rollback --all',
  'npx knex migrate:latest',
  'npx knex seed:run',
]) {
  execSync(cmd, { stdio: 'inherit' });
}
