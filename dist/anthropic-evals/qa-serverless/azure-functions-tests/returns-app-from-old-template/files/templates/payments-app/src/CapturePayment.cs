using System;
using System.Text.Json;
using Microsoft.Azure.WebJobs;
using Microsoft.Extensions.Logging;

namespace PaymentsApp;

public record Capture(string PaymentId, decimal Amount);

public static class CapturePayment
{
    [FunctionName("CapturePayment")]
    public static void Run([QueueTrigger("captures")] string message, ILogger log)
    {
        var capture = JsonSerializer.Deserialize<Capture>(message)
            ?? throw new ArgumentException("empty message");
        if (capture.Amount <= 0) throw new ArgumentException("amount must be positive");
        log.LogInformation("Captured {PaymentId}", capture.PaymentId);
    }
}
