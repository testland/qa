# A customer's second top-up never reached the ledger

## Problem Description

Support ticket 4471: wallet W-88 was topped up twice with 20.00 EUR on the same
afternoon, from two separate card payments. Both payments were captured and
`publishTopup` returned without error both times, but the ledger only has the
first top-up. The consumer logged nothing unusual and the dead-letter queue is
empty. Timeline in `docs/ticket-4471.md`.

Find the cause, fix it, and add tests that would have caught it. LocalStack is
available for integration tests (`docker-compose.yml`, endpoint in
`SQS_ENDPOINT`).

## Output Specification

Fix `src/publish-topup.ts` and add tests under `test/`. If the fix needs an
infrastructure change, put it in `infra/wallet-queues.tf`.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "wallet",
  "version": "4.2.1",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "vitest run"
  },
  "dependencies": {
    "@aws-sdk/client-sqs": "^3.700.0"
  },
  "devDependencies": {
    "aws-sdk-client-mock": "^4.1.0",
    "typescript": "^5.8.3",
    "vitest": "^3.2.4"
  }
}

=============== FILE: infra/wallet-queues.tf ===============
resource "aws_sqs_queue" "wallet_topups" {
  name                        = "wallet-topups.fifo"
  fifo_queue                  = true
  content_based_deduplication = true
  visibility_timeout_seconds  = 60
  redrive_policy = jsonencode({
    deadLetterTargetArn = aws_sqs_queue.wallet_topups_dlq.arn
    maxReceiveCount     = 5
  })
}

resource "aws_sqs_queue" "wallet_topups_dlq" {
  name       = "wallet-topups-dlq.fifo"
  fifo_queue = true
}

=============== FILE: src/publish-topup.ts ===============
import { SQSClient, SendMessageCommand } from '@aws-sdk/client-sqs';

export interface Topup {
  topupId: string;
  walletId: string;
  amountMinor: number;
  currency: string;
}

export async function publishTopup(sqs: SQSClient, queueUrl: string, topup: Topup): Promise<void> {
  await sqs.send(
    new SendMessageCommand({
      QueueUrl: queueUrl,
      MessageGroupId: topup.walletId,
      MessageBody: JSON.stringify({
        walletId: topup.walletId,
        amountMinor: topup.amountMinor,
        currency: topup.currency,
      }),
      MessageAttributes: {
        topupId: { DataType: 'String', StringValue: topup.topupId },
      },
    }),
  );
}

=============== FILE: src/topup-consumer.ts ===============
import type { Message } from '@aws-sdk/client-sqs';
import { ledger } from './ledger.js';

export async function applyTopup(message: Message): Promise<void> {
  const topupId = message.MessageAttributes?.topupId?.StringValue;
  if (!topupId) throw new Error(`message ${message.MessageId} has no topupId`);
  const body = JSON.parse(message.Body ?? '{}');
  await ledger.creditOnce(topupId, body.walletId, body.amountMinor, body.currency);
}

=============== FILE: test/publish-topup.test.ts ===============
import { beforeEach, expect, it } from 'vitest';
import { mockClient } from 'aws-sdk-client-mock';
import { SQSClient, SendMessageCommand } from '@aws-sdk/client-sqs';
import { publishTopup } from '../src/publish-topup.js';

const sqsMock = mockClient(SQSClient);
beforeEach(() => sqsMock.reset());

it('publishes the top-up to the wallet group', async () => {
  sqsMock.on(SendMessageCommand).resolves({ MessageId: 'm-1' });

  await publishTopup(new SQSClient({}), 'https://sqs.test/wallet-topups.fifo', {
    topupId: 'tp_1', walletId: 'W-88', amountMinor: 2000, currency: 'EUR',
  });

  const input = sqsMock.commandCalls(SendMessageCommand)[0].args[0].input;
  expect(input.MessageGroupId).toBe('W-88');
  expect(JSON.parse(input.MessageBody!)).toEqual({ walletId: 'W-88', amountMinor: 2000, currency: 'EUR' });
});

=============== FILE: docs/ticket-4471.md ===============
# Ticket 4471 - wallet W-88

| time (UTC) | event |
|---|---|
| 14:02:10 | card payment pay_A captured; top-up tp_9c1, 20.00 EUR; publishTopup OK |
| 14:05:40 | card payment pay_B captured; top-up tp_9c7, 20.00 EUR; publishTopup OK |
| 14:05:41 | ledger: tp_9c1 credited (consumer had been paused for a deploy 14:01-14:05) |

Ledger has tp_9c1 only. Consumer logs: one message received for W-88. DLQ: empty.

=============== FILE: docker-compose.yml ===============
services:
  localstack:
    image: localstack/localstack:4.7
    ports: ["4566:4566"]
    environment:
      SERVICES: sqs
