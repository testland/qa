using System.Net.Http.Json;

namespace Payments.Client;

public sealed class PaymentsClient
{
    private readonly HttpClient _http;

    public PaymentsClient(Uri baseUrl) => _http = new HttpClient { BaseAddress = baseUrl };

    public async Task<Payment> CapturePaymentAsync(string orderId, decimal amount, CancellationToken ct = default)
    {
        var reply = await _http.PostAsJsonAsync("/payments", new { orderId, amount }, ct);
        reply.EnsureSuccessStatusCode();
        return (await reply.Content.ReadFromJsonAsync<Payment>(cancellationToken: ct))!;
    }

    public async Task<RefundResult> RefundAsync(string paymentId, decimal amount, CancellationToken ct = default)
    {
        var reply = await _http.PostAsJsonAsync($"/payments/{paymentId}/refunds", new { amount }, ct);
        return (await reply.Content.ReadFromJsonAsync<RefundResult>(cancellationToken: ct))!;
    }

    public Task<Payment?> GetPaymentAsync(string paymentId, CancellationToken ct = default) =>
        _http.GetFromJsonAsync<Payment>($"/payments/{paymentId}", ct);
}

public sealed record Payment(string Id, string OrderId, decimal Captured, decimal Refunded, string Status);

public sealed record RefundResult(bool Accepted, string? Reason);
