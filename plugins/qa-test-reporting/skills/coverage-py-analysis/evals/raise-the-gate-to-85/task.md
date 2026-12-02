# Raise the orders-service coverage gate from 80% to 85%

## Problem Description

Platform is moving every Python service to an 85% coverage minimum by the end of
the quarter. `orders-service` currently gates at 80%, and the last CI run on main
printed 90% total (the report is attached as `reports/main-coverage.txt`), so on
paper this is a one-line change and we have room to spare.

Before I merge it I want to know how much headroom we really have, because the
next two sprints are mostly refunds work and I need to know whether the gate is
going to start blocking people.

coverage.py is not installed in this sandbox, so you will have to reason from
the attached report rather than re-running it.

## Output Specification

- Update `.coveragerc` (and `ci/test.sh` if needed) for the new gate.
- Write `docs/coverage-gate.md`: the coverage figure the gate will actually see
  on main after your change, how you computed it from the attached report, the
  headroom against 85, and which files to work on first if there is a shortfall.
- Do not edit anything under `src/` or `tests/`.

## Input Files

Extract the following files before beginning.

=============== FILE: .coveragerc ===============
[run]
omit =
    */site-packages/*
    */.venv/*

[report]
fail_under = 80
show_missing = True
skip_empty = False

=============== FILE: ci/test.sh ===============
#!/usr/bin/env bash
set -euo pipefail

python -m pip install -r requirements-dev.txt
coverage run -m pytest -q
coverage report
coverage xml -o reports/coverage.xml

=============== FILE: pytest.ini ===============
[pytest]
testpaths = tests
pythonpath = src
addopts = -p no:cacheprovider

=============== FILE: reports/main-coverage.txt ===============
$ coverage report
Name                      Stmts   Miss  Cover   Missing
-------------------------------------------------------
conftest.py                  18      0   100%
src/orders/__init__.py        0      0   100%
src/orders/api.py            64     11    83%   41-44, 88-92, 120, 131
src/orders/pricing.py        88     17    81%   57-63, 101-108, 140, 152
src/orders/refunds.py        71     31    56%   22-30, 44-64, 96
src/orders/repository.py     53      6    89%   70-75
src/orders/validation.py     40      4    90%   33-36
tests/__init__.py             0      0   100%
tests/test_api.py            96      0   100%
tests/test_pricing.py       121      0   100%
tests/test_refunds.py        38      0   100%
tests/test_repository.py     61      2    97%   88-89
tests/test_validation.py     47      0   100%
-------------------------------------------------------
TOTAL                       697     71    90%
