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
