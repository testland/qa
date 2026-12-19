resource "aws_sqs_queue" "refunds" {
  name                       = "refunds"
  visibility_timeout_seconds = 120
  receive_wait_time_seconds  = 20
  redrive_policy = jsonencode({
    deadLetterTargetArn = aws_sqs_queue.refunds_dlq.arn
    maxReceiveCount     = 4
  })
}

resource "aws_sqs_queue" "refunds_dlq" {
  name                      = "refunds-dlq"
  message_retention_seconds = 1209600
}
