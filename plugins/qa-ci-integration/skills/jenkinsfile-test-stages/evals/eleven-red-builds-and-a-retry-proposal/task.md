# Eleven red builds and a retry proposal

## Problem Description

The `web-shop` pipeline on Jenkins went red eleven times on `main` in November.
Ten of those builds went green when someone pressed Rebuild. One of the
developers has proposed a fix in the team channel:

> Ten out of eleven went green on rebuild. Let's put `options { retry(3) }` on the
> pipeline and stop rebuilding by hand.

The team lead would like a proper change instead of a one-line vote. The
Jenkinsfile, the Playwright config and a list of the red builds with what each
log shows are attached. Typical stage times: Install 2 minutes, Unit 4 minutes,
E2E 25 minutes.

## Output Specification

- The final `Jenkinsfile` (and `playwright.config.ts` if you change it).
- A reply to the developer's proposal for the team channel that explains what
  the change does about the red builds in the list.

## Input Files

Extract the following files before beginning.

=============== FILE: Jenkinsfile ===============
pipeline {
    agent {
        docker {
            image 'mcr.microsoft.com/playwright:v1.50.0-noble'
            label 'docker'
        }
    }

    environment {
        CI = 'true'
    }

    stages {
        stage('Install') {
            steps {
                sh 'npm ci'
            }
        }
        stage('Unit') {
            steps {
                sh 'npx jest --ci'
            }
        }
        stage('E2E') {
            steps {
                sh 'npx playwright test'
            }
        }
    }

    post {
        always {
            junit 'reports/*.xml'
            archiveArtifacts artifacts: 'playwright-report/**', allowEmptyArchive: true
        }
    }
}

=============== FILE: playwright.config.ts ===============
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  retries: 0,
  reporter: [
    ['html', { open: 'never' }],
    ['junit', { outputFile: 'reports/e2e-junit.xml' }],
  ],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:3000',
    trace: 'retain-on-failure',
  },
});

=============== FILE: ci/red-builds-2026-11.md ===============
# Red builds on main, November

| Build | Stage | What the log shows | After Rebuild |
|---|---|---|---|
| #2188 | Install | `npm error code ECONNRESET` ... `request to https://registry.npmjs.org/@babel%2fcore failed, reason: socket hang up` | green |
| #2193 | E2E | `checkout.spec.ts:58 › applies the voucher before tax`: Timed out 5000ms waiting for `expect(locator).toHaveText("€90.00")`, received "€100.00" | green |
| #2201 | Install | `npm error code ECONNRESET` ... `socket hang up` | green |
| #2207 | Install | no output after `+ npm ci` at 18:42; aborted by hand at 03:51 the next morning (9 h 09 min on an executor) | green |
| #2210 | E2E | `checkout.spec.ts:58 › applies the voucher before tax`: same timeout, received "€100.00" | green |
| #2214 | E2E | `checkout.spec.ts:58 › applies the voucher before tax`: same timeout, received "€100.00" | green |
| #2219 | Install | `npm error code ECONNRESET` ... `socket hang up` | green |
| #2222 | E2E | `checkout.spec.ts:91 › pays with a saved card`: `expect(locator).toBeVisible()` failed, "Order confirmed" never shown | red again; fixed by reverting the payment form change in #2226 |
| #2224 | E2E | `checkout.spec.ts:58 › applies the voucher before tax`: same timeout, received "€100.00" | green |
| #2230 | Install | `npm error code ECONNRESET` ... `socket hang up` | green |
| #2233 | E2E | `checkout.spec.ts:58 › applies the voucher before tax`: same timeout, received "€100.00" | green |
