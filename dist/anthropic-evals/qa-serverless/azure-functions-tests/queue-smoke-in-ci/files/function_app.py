import json
import logging

import azure.functions as func

app = func.FunctionApp()


@app.queue_trigger(arg_name="msg", queue_name="orders", connection="AzureWebJobsStorage")
def process_order(msg: func.QueueMessage) -> None:
    order = json.loads(msg.get_body().decode("utf-8"))
    logging.info("Processed order %s (%s x%s)", order["orderId"], order["sku"], order["qty"])


@app.timer_trigger(arg_name="timer", schedule="0 0 2 * * *", run_on_startup=False)
def nightly_reconcile(timer: func.TimerRequest) -> None:
    logging.info("Reconcile run started (past_due=%s)", timer.past_due)
