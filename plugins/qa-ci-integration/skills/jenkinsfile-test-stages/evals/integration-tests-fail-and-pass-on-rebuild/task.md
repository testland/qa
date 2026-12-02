# Integration tests fail, then pass on rebuild

## Problem Description

The integration tests of `orders-api` fail a few times a week with errors that
make no sense for the change being built: missing tables, duplicate keys, more
rows than the test inserted. A rebuild always passes. The unit tests never fail
this way.

Two Jenkins jobs on the same controller build this repository:

- `orders-api`, a Multibranch Pipeline that builds `main`, feature branches and
  pull requests from the root `Jenkinsfile`;
- `orders-api-nightly`, a plain Pipeline job that runs
  `jenkins/orders-api-nightly.Jenkinsfile` from `main` at night.

Both use the QA database `orders_qa` on the shared server `qa-db-01`. The DBA
team gives each service one database and one login on that server; services may
not create databases or schemas there.

November's failures and the build history around them are attached.

## Output Specification

- The updated `Jenkinsfile` and `jenkins/orders-api-nightly.Jenkinsfile`, in full.
- A short explanation for the team of what was causing the failures and what the
  change does.

## Input Files

Extract the following files before beginning.

=============== FILE: Jenkinsfile ===============
pipeline {
    agent {
        docker {
            image 'node:22.11-bookworm'
            label 'docker'
        }
    }

    environment {
        CI = 'true'
        QA_DB_URL = 'postgres://orders_qa:Qa-Orders-2024@qa-db-01.internal:5432/orders_qa'
    }

    options {
        timeout(time: 40, unit: 'MINUTES')
        timestamps()
    }

    stages {
        stage('Install') {
            steps {
                sh 'npm ci'
            }
        }
        stage('Tests') {
            parallel {
                stage('Unit') {
                    steps {
                        sh 'npm run test:unit'
                    }
                }
                stage('Integration') {
                    steps {
                        sh 'npm run db:reset'
                        sh 'npm run test:integration'
                    }
                }
            }
        }
    }

    post {
        always {
            junit 'reports/**/*.xml'
        }
    }
}

=============== FILE: jenkins/orders-api-nightly.Jenkinsfile ===============
pipeline {
    agent {
        docker {
            image 'node:22.11-bookworm'
            label 'docker'
        }
    }

    triggers {
        cron('H 2 * * *')
    }

    environment {
        CI = 'true'
        QA_DB_URL = 'postgres://orders_qa:Qa-Orders-2024@qa-db-01.internal:5432/orders_qa'
    }

    options {
        timeout(time: 60, unit: 'MINUTES')
    }

    stages {
        stage('Install') {
            steps { sh 'npm ci' }
        }
        stage('Reset database') {
            steps { sh 'npm run db:reset' }
        }
        stage('Integration') {
            steps { sh 'npm run test:integration' }
        }
        stage('Contract') {
            steps { sh 'npm run test:contract' }
        }
    }

    post {
        always {
            junit 'reports/**/*.xml'
        }
    }
}

=============== FILE: scripts/db-reset.js ===============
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

=============== FILE: docs/integration-failures-2026-11.md ===============
# Integration failures, November (times UTC)

Every build below passed when rebuilt. Unit tests passed in all of them.

| When | Build | Failing test | Error |
|---|---|---|---|
| 03 Nov 10:14 | orders-api/PR-1162 #4 | orders > creates an order with two items | duplicate key value violates unique constraint "orders_pkey" |
| 03 Nov 10:15 | orders-api/main #388 | refunds > partial refund keeps the remaining balance | relation "order_items" does not exist |
| 09 Nov 02:06 | orders-api-nightly #212 | contract > GET /orders/{id} matches the consumer pact | relation "orders" does not exist |
| 14 Nov 16:41 | orders-api/feature%2Frefund-split #11 | refunds > refund of a cancelled order is rejected | expected 1 row, received 3 |
| 21 Nov 09:02 | orders-api/PR-1201 #2 | orders > lists orders by customer | duplicate key value violates unique constraint "orders_pkey" |

Integration (or nightly) start times around each failure, from build history:

- 03 Nov: PR-1162 #4 at 10:12:40, main #388 at 10:13:05
- 09 Nov: orders-api-nightly #212 at 02:00:30 (Integration done 02:04:10,
  Contract started 02:04:12); PR-1187 #3 Integration at 02:05:50
- 14 Nov: feature%2Frefund-split #11 at 16:39:58, PR-1190 #1 at 16:40:31
- 21 Nov: PR-1201 #2 at 09:00:12, PR-1201 #3 at 09:01:47 (a second push to the
  same pull request)
