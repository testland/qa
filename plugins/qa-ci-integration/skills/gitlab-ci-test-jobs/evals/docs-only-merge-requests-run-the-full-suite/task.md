# Docs-only merge requests run the full suite

## Problem Description

About a third of the merge requests in `storefront-web` change documentation and
nothing else: pages under `docs/`, `README.md` or `CHANGELOG.md`. Each of them still
waits about 25 minutes for lint, unit and e2e before it can be merged, and the
writers have started asking developers to merge their pages for them.

We want merge requests that change documentation only to skip lint, unit and
e2e. Everything else has to keep working the way it does now:

- every push to `main` runs the full pipeline, whatever it changed;
- the nightly scheduled pipeline on `main` keeps running e2e;
- `docs-lint` keeps checking Markdown on merge requests and on `main`.

The current pipeline and a listing of the repository are attached. Renovate opens
our dependency-update merge requests.

## Output Specification

- The final `.gitlab-ci.yml`.
- A few lines for the merge request description that explain the change to the
  reviewers.

## Input Files

Extract the following files before beginning.

=============== FILE: .gitlab-ci.yml ===============
stages:
  - lint
  - test

default:
  image: node:22.11-bookworm

variables:
  npm_config_cache: "$CI_PROJECT_DIR/.npm"
  E2E_BASE_URL: "https://staging.storefront.example.com"
  E2E_ADMIN_USER: "e2e-admin"
  E2E_ADMIN_PASSWORD: "Wint3r-Sale-2025!"

cache:
  key:
    files:
      - package-lock.json
  paths:
    - .npm/

docs-lint:
  stage: lint
  script:
    - npx --yes markdownlint-cli2@0.17.2 "docs/**/*.md" README.md CHANGELOG.md
  only:
    - merge_requests
    - main

lint:
  stage: lint
  script:
    - npm ci --prefer-offline
    - npm run lint
    - npm run typecheck
  only:
    - merge_requests
    - main

unit:
  stage: test
  script:
    - npm ci --prefer-offline
    - npx jest --ci
  artifacts:
    when: always
    reports:
      junit: reports/junit.xml
  only:
    - merge_requests
    - main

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
  only:
    - merge_requests
    - main
    - schedules

=============== FILE: ci/repo-tree.txt ===============
.
├── .gitlab-ci.yml
├── .markdownlint-cli2.jsonc
├── CHANGELOG.md
├── README.md
├── docs
│   ├── adr
│   │   └── 0007-payment-retries.md
│   ├── architecture.md
│   └── runbooks
│       └── refunds.md
├── e2e
│   ├── checkout.spec.ts
│   └── fixtures
│       └── users.ts
├── eslint.config.js
├── jest.config.js
├── package-lock.json
├── package.json
├── playwright.config.ts
├── renovate.json
├── src
│   ├── cart
│   │   ├── total.ts
│   │   └── voucher.ts
│   ├── checkout
│   │   └── payment.ts
│   └── index.ts
├── tests
│   ├── cart.test.ts
│   └── checkout.test.ts
└── tsconfig.json
