import type { Message } from '@aws-sdk/client-sqs';
import { ledger } from './ledger.js';

export async function applyTopup(message: Message): Promise<void> {
  const topupId = message.MessageAttributes?.topupId?.StringValue;
  if (!topupId) throw new Error(`message ${message.MessageId} has no topupId`);
  const body = JSON.parse(message.Body ?? '{}');
  await ledger.creditOnce(topupId, body.walletId, body.amountMinor, body.currency);
}
