import json

from aws_lambda_powertools import Logger

from pricing import quote_total

logger = Logger()


@logger.inject_lambda_context
def handler(event, context):
    body = json.loads(event.get("body") or "{}")
    total = quote_total(body["weight_kg"], body["zone"])
    logger.info("quoted", extra={"zone": body["zone"], "total": str(total)})
    return {"statusCode": 200, "body": json.dumps({"total": str(total)})}
