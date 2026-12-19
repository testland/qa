# The order processor smoke step has never passed in CI

## Problem Description

`function_app.py` has two non-HTTP functions: `process_order` (queue trigger on
`orders`) and `nightly_reconcile` (timer, 02:00 UTC). `scripts/smoke.sh` is
meant to start the app on the CI runner, fire both functions once and check the
host log for the line each one writes. Unit tests pass in CI; the smoke step
has failed on every run since it was added three weeks ago.

It works on my machine. I run the Azurite extension in VS Code all day and I
have my own `local.settings.json`. In CI the script reaches the `grep` and
finds nothing. The workflow log is mostly the host's start-up output and then
the two curl calls, which print nothing.

## Output Specification

- Make the smoke step pass in CI for the right reasons: both functions really
  run on the CI runner and the check proves it.
- Change `scripts/smoke.sh` and `.github/workflows/ci.yml` (and add files if
  needed). Do not change `function_app.py` behaviour.
- Keep the step self-contained: no Azure subscription, no shared storage
  account.

## Input Files

Extract the following files before beginning.

=============== FILE: function_app.py ===============
import json
import logging

import azure.functions as func

app = func.FunctionApp()


@app.queue_trigger(arg_name="msg", queue_name="orders", connection="AzureWebJobsStorage")
def process_order(msg: func.QueueMessage) -> None:
    order = json.loads(msg.get_body().decode("utf-8"))
    logging.info("Processed order %s (%s x%s)", order["orderId"], order["sku"], order["qty"])


@app.timer_trigger(arg_name="timer", schedule="0 0 2 * * *", run_on_startup=False)
def nightly_reconcile(timer: func.TimerRequest) -> None:
    logging.info("Reconcile run started (past_due=%s)", timer.past_due)

=============== FILE: host.json ===============
{
  "version": "2.0",
  "logging": { "logLevel": { "default": "Information" } },
  "extensionBundle": {
    "id": "Microsoft.Azure.Functions.ExtensionBundle",
    "version": "[4.*, 5.0.0)"
  }
}

=============== FILE: requirements.txt ===============
azure-functions==1.21.3

=============== FILE: local.settings.sample.json ===============
{
  "IsEncrypted": false,
  "Values": {
    "FUNCTIONS_WORKER_RUNTIME": "python",
    "AzureWebJobsStorage": "<your storage connection string>"
  }
}

=============== FILE: .gitignore ===============
.venv/
__pycache__/
local.settings.json

=============== FILE: scripts/smoke.sh ===============
#!/usr/bin/env bash
set -euo pipefail

func start > func.log 2>&1 &
sleep 20

curl -s -X POST http://localhost:7071/admin/functions/process_order \
  -d '{"orderId": 42, "sku": "KB-104", "qty": 2}'

curl -s -X POST http://localhost:7071/admin/functions/nightly_reconcile

sleep 5
grep -q "Processed order 42" func.log
grep -q "Reconcile run started" func.log
echo "smoke OK"

=============== FILE: .github/workflows/ci.yml ===============
name: ci
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-python@v5
        with: { python-version: '3.11' }
      - run: pip install -r requirements.txt pytest
      - run: pytest tests/unit
      - run: npm i -g azure-functions-core-tools@4 --unsafe-perm true
      - run: bash scripts/smoke.sh
