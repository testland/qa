# Invoicing stack has unit tests only: build the integration layer and budgets

## Problem Description

The invoicing service (AWS SAM, `template.json`) has three functions and only
unit tests. Before we add more functions we want a proper integration layer:
an inventory of what exists, test events per event source, time budgets per
function that CI enforces, and a CI layout. Our infra people keep the template
in JSON because their generator emits it.

## Output Specification

Create:

- `tests/inventory.json`: every function with runtime, handler, timeout,
  memory and event sources, taken from `template.json`.
- `tests/budgets.json`: per-function time budgets, and the configuration
  constraints each function's event source imposes.
- `tests/config-budgets.test.js`: a `node --test` file that reads
  `template.json` and `tests/budgets.json` and fails on any violation. It must
  run with Node 22 and no packages. Run it before you finish and report what it
  flags; do not change `template.json` to make it pass - list the change you
  recommend instead.
- `tests/fixtures/events/` with one event per event source, and
  `tests/integration/<function>.test.js` skeletons that use them.
- `.github/workflows/serverless-tests.yml`.
- `tests/README.md` with the coverage matrix.

## Input Files

Extract the following files before beginning.

=============== FILE: template.json ===============
{
  "AWSTemplateFormatVersion": "2010-09-09",
  "Transform": "AWS::Serverless-2016-10-31",
  "Globals": { "Function": { "Runtime": "nodejs22.x", "MemorySize": 512 } },
  "Resources": {
    "GetInvoiceFunction": {
      "Type": "AWS::Serverless::Function",
      "Properties": {
        "CodeUri": "src/",
        "Handler": "get-invoice.handler",
        "Timeout": 10,
        "Events": {
          "Api": { "Type": "Api", "Properties": { "Path": "/invoices/{id}", "Method": "GET" } }
        }
      }
    },
    "RenderInvoicePdfFunction": {
      "Type": "AWS::Serverless::Function",
      "Properties": {
        "CodeUri": "src/",
        "Handler": "render-pdf.handler",
        "Timeout": 120,
        "MemorySize": 1536,
        "Events": {
          "Queue": {
            "Type": "SQS",
            "Properties": { "Queue": { "Fn::GetAtt": ["RenderQueue", "Arn"] }, "BatchSize": 5 }
          }
        }
      }
    },
    "ArchiveInvoiceFunction": {
      "Type": "AWS::Serverless::Function",
      "Properties": {
        "CodeUri": "src/",
        "Handler": "archive.handler",
        "Timeout": 60,
        "Events": {
          "Upload": {
            "Type": "S3",
            "Properties": { "Bucket": { "Ref": "InvoiceBucket" }, "Events": "s3:ObjectCreated:*" }
          }
        }
      }
    },
    "RenderQueue": {
      "Type": "AWS::SQS::Queue",
      "Properties": {
        "VisibilityTimeout": 180,
        "RedrivePolicy": {
          "deadLetterTargetArn": { "Fn::GetAtt": ["RenderDLQ", "Arn"] },
          "maxReceiveCount": 3
        }
      }
    },
    "RenderDLQ": { "Type": "AWS::SQS::Queue" },
    "InvoiceBucket": { "Type": "AWS::S3::Bucket" }
  }
}

=============== FILE: src/render-pdf.js ===============
const { renderInvoice } = require('./pdf');
const { putObject } = require('./storage');

// Renders each invoice in the batch (about 15-20 s per invoice at p95).
// Any failure throws, so SQS redelivers the whole batch.
exports.handler = async (event) => {
  for (const record of event.Records) {
    const { invoiceId } = JSON.parse(record.body);
    await putObject(`pdf/${invoiceId}.pdf`, await renderInvoice(invoiceId));
  }
};

=============== FILE: src/get-invoice.js ===============
const INVOICE_ID = /^INV-\d{6}$/;

function parseInvoiceId(event) {
  const id = event?.pathParameters?.id;
  return INVOICE_ID.test(id ?? '') ? id : null;
}

exports.parseInvoiceId = parseInvoiceId;
exports.handler = async (event) => {
  const id = parseInvoiceId(event);
  if (!id) return { statusCode: 400, body: JSON.stringify({ error: 'bad invoice id' }) };
  return { statusCode: 200, body: JSON.stringify({ id }) };
};

=============== FILE: package.json ===============
{
  "name": "invoicing",
  "version": "4.0.2",
  "private": true,
  "scripts": { "test": "node --test \"test/unit/**/*.test.js\"" }
}

=============== FILE: test/unit/get-invoice.test.js ===============
const test = require('node:test');
const assert = require('node:assert/strict');
const { parseInvoiceId, handler } = require('../../src/get-invoice');

test('accepts a well-formed invoice id', () => {
  assert.equal(parseInvoiceId({ pathParameters: { id: 'INV-004211' } }), 'INV-004211');
});

test('rejects a malformed id with 400', async () => {
  const res = await handler({ pathParameters: { id: '4211' } });
  assert.equal(res.statusCode, 400);
});
