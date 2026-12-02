# Nobody should have to press Retry

## Problem Description

The `storefront-web` team lead is tired of red pipelines that go green when
someone presses Retry. Her message to the team:

> Fourteen times in November somebody had to open a failed job and press Retry,
> and twelve of those reruns went green. That is people babysitting CI. I want the
> pipeline to retry on its own so this stops landing on whoever happens to be
> watching.

One of the developers exported every failed job from November with the GitLab
jobs API (`scope=failed`), including the `failure_reason` field and whether a
person retried it. The export and the current pipeline are attached. The jobs run
on the group's Kubernetes runners.

## Output Specification

- The final `.gitlab-ci.yml`. Keep the job names, stages and images as they are.
- `docs/ci-retries.md`: a short note for the team that says what the pipeline now
  retries by itself and what still needs a person, based on what happened in
  November.

## Input Files

Extract the following files before beginning.

=============== FILE: .gitlab-ci.yml ===============
stages:
  - lint
  - test

default:
  image: node:22.11-bookworm
  tags:
    - k8s-autoscale

variables:
  npm_config_cache: "$CI_PROJECT_DIR/.npm"

cache:
  key:
    files:
      - package-lock.json
  paths:
    - .npm/

lint:
  stage: lint
  script:
    - npm ci --prefer-offline
    - npm run lint
    - npm run typecheck

unit:
  stage: test
  script:
    - npm ci --prefer-offline
    - npx jest --ci
  artifacts:
    when: always
    reports:
      junit: reports/junit.xml

e2e:
  stage: test
  image: mcr.microsoft.com/playwright:v1.50.0-noble
  script:
    - npm ci --prefer-offline
    - npx playwright test
  artifacts:
    when: always
    paths:
      - playwright-report/
    reports:
      junit: reports/e2e-junit.xml
    expire_in: 7 days

=============== FILE: ci/failed-jobs-2026-11.csv ===============
date,pipeline,job,failure_reason,first_error_line,retried_by_hand,rerun_result
2026-11-03,88412,unit,runner_system_failure,"ERROR: Job failed (system failure): prepare environment: waiting for pod running: timed out waiting for pod to start",yes,success
2026-11-04,88470,unit,script_failure,"● checkout › applies the voucher before tax: expect(received).toBe(expected) Expected: 108 Received: 110",yes,success
2026-11-05,88533,e2e,runner_system_failure,"ERROR: Job failed (system failure): prepare environment: waiting for pod running: timed out waiting for pod to start",yes,success
2026-11-06,88561,lint,script_failure,"src/cart/total.ts 14:7 error 'discount' is assigned a value but never used @typescript-eslint/no-unused-vars",no,
2026-11-07,88602,unit,script_failure,"● checkout › applies the voucher before tax: expect(received).toBe(expected) Expected: 108 Received: 110",yes,success
2026-11-10,88715,lint,api_failure,"There has been an API failure, please try again",yes,success
2026-11-11,88760,unit,script_failure,"● checkout › applies the voucher before tax: expect(received).toBe(expected) Expected: 108 Received: 110",yes,success
2026-11-12,88801,e2e,script_failure,"✘ checkout.spec.ts:41 › guest checkout › pays with a saved card: Timed out 10000ms waiting for expect(locator).toHaveText(""Order confirmed"")",yes,failed
2026-11-12,88804,e2e,script_failure,"✘ checkout.spec.ts:41 › guest checkout › pays with a saved card: Timed out 10000ms waiting for expect(locator).toHaveText(""Order confirmed"")",yes,failed
2026-11-14,88890,unit,runner_system_failure,"ERROR: Job failed (system failure): pod ""runner-7xq2k-project-4411-concurrent-3"" status is ""Failed""",yes,success
2026-11-18,88977,unit,script_failure,"● checkout › applies the voucher before tax: expect(received).toBe(expected) Expected: 108 Received: 110",yes,success
2026-11-19,89020,lint,runner_system_failure,"ERROR: Job failed (system failure): prepare environment: waiting for pod running: timed out waiting for pod to start",yes,success
2026-11-21,89101,unit,script_failure,"● checkout › applies the voucher before tax: expect(received).toBe(expected) Expected: 108 Received: 110",yes,success
2026-11-25,89240,e2e,runner_system_failure,"ERROR: Job failed (system failure): pod ""runner-9bd4m-project-4411-concurrent-1"" status is ""Failed""",yes,success
2026-11-27,89302,unit,script_failure,"● checkout › applies the voucher before tax: expect(received).toBe(expected) Expected: 108 Received: 110",yes,success

=============== FILE: ci/notes-2026-11.md ===============
# CI notes, November

- 12 Nov: guest checkout with a saved card broke in !1187 (payment form refactor).
  Two pipelines on the MR were retried and failed again; fixed in !1190.
- 6 Nov: lint error on main after a direct push; fixed in the next commit.
- Typical durations: lint 3 min, unit 7 min, e2e 18 min.
