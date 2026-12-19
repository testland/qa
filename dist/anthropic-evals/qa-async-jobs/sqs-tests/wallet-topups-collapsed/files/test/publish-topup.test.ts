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
