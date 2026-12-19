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
