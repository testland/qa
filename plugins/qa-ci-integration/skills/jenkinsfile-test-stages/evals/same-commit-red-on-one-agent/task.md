# Same commit, red on one agent

## Problem Description

The `invoice-service` build on Jenkins goes red about one run in three, always
with the same two failing tests, and goes green again when someone presses
Build Now. Nobody can reproduce the failures on their laptop. The team has
started ignoring red builds, which is worse than the failures themselves.

The Jenkinsfile, the two tests that fail with the code they test, the recent
build history and the platform team's inventory of the `linux` agents are
attached.

Fix it in the pipeline; leave the application code and the tests as they are.

## Output Specification

- The final `Jenkinsfile`.
- A short note for the platform team's channel that says what was wrong and
  what the pipeline does now.

## Input Files

Extract the following files before beginning.

=============== FILE: Jenkinsfile ===============
pipeline {
    agent { label 'linux' }

    options {
        timeout(time: 20, unit: 'MINUTES')
        timestamps()
    }

    stages {
        stage('Install') {
            steps {
                sh 'npm ci'
            }
        }
        stage('Test') {
            steps {
                sh 'npx jest --ci'
            }
        }
    }

    post {
        always {
            junit 'reports/junit.xml'
        }
    }
}

=============== FILE: package.json ===============
{
  "name": "invoice-service",
  "version": "2.4.0",
  "private": true,
  "engines": {
    "node": "22.x"
  },
  "scripts": {
    "test": "jest"
  },
  "jest": {
    "reporters": [
      "default",
      ["jest-junit", { "outputDirectory": "reports", "outputName": "junit.xml" }]
    ]
  },
  "devDependencies": {
    "jest": "^29.7.0",
    "jest-junit": "^16.0.0"
  }
}

=============== FILE: src/report.js ===============
// Largest invoices first, for the monthly report.
function topInvoices(rows, n = 5) {
  return rows.toSorted((a, b) => b.amount - a.amount).slice(0, n);
}

module.exports = { topInvoices };

=============== FILE: src/billing.js ===============
// The calendar day an invoice is billed on, as YYYY-MM-DD.
function billingDay(issuedAt) {
  const d = new Date(issuedAt);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

module.exports = { billingDay };

=============== FILE: test/report.test.js ===============
const { topInvoices } = require('../src/report');

test('monthly report lists invoices by amount, largest first', () => {
  const rows = [{ id: 'a', amount: 40 }, { id: 'b', amount: 90 }, { id: 'c', amount: 65 }];
  expect(topInvoices(rows, 2).map((r) => r.id)).toEqual(['b', 'c']);
  expect(rows[0].id).toBe('a');
});

=============== FILE: test/billing.test.js ===============
const { billingDay } = require('../src/billing');

test('an invoice issued 23:30 UTC on 30 Nov is billed in November', () => {
  expect(billingDay('2026-11-30T23:30:00Z')).toBe('2026-11-30');
});

=============== FILE: ci/build-history.txt ===============
#  Result   Agent         Tests
141 SUCCESS lnx-build-03  58 passed
142 FAILURE lnx-build-05  56 passed, 2 failed
143 SUCCESS lnx-build-07  58 passed
144 SUCCESS lnx-build-03  58 passed
145 FAILURE lnx-build-05  56 passed, 2 failed
146 SUCCESS lnx-build-07  58 passed
147 SUCCESS lnx-build-03  58 passed
148 FAILURE lnx-build-05  56 passed, 2 failed

Failures in #142, #145 and #148 (identical each time):
  monthly report lists invoices by amount, largest first
    TypeError: rows.toSorted is not a function
  an invoice issued 23:30 UTC on 30 Nov is billed in November
    Expected: "2026-11-30"
    Received: "2026-12-01"

=============== FILE: ci/linux-agents.md ===============
# Agents with the `linux` label

| Agent | OS | `node` on PATH | System time zone | Docker Engine |
|---|---|---|---|---|
| lnx-build-03 | Ubuntu 24.04 | 22.11.0 | UTC | 27.3 |
| lnx-build-05 | Debian 12 | 18.19.0 (Debian package) | Europe/Berlin | 27.3 |
| lnx-build-07 | Ubuntu 22.04 | 20.18.1 | UTC | 27.3 |

lnx-build-05 keeps Debian's Node and the Berlin time zone for the warehouse
team's legacy jobs.

Pipeline-related plugins on the controller (full list): Pipeline, Pipeline:
Declarative, Docker Pipeline, Git, JUnit, Timestamper, Credentials Binding,
Lockable Resources.
