resource "aws_sqs_queue" "stock_events" {
  name                       = "stock-events"
  visibility_timeout_seconds = 30
  receive_wait_time_seconds  = 10
  redrive_policy = jsonencode({
    deadLetterTargetArn = aws_sqs_queue.stock_events_dlq.arn
    maxReceiveCount     = 5
  })
}

resource "aws_sqs_queue" "stock_events_dlq" {
  name = "stock-events-dlq"
}
