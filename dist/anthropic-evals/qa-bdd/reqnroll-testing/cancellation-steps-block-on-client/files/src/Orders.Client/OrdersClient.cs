using System.Net.Http.Json;

namespace Orders.Client;

public sealed class OrdersClient(Uri baseUrl)
{
    private readonly HttpClient _http = new() { BaseAddress = baseUrl };

    public async Task<Order> PlaceOrderAsync(string customerId, string sku, CancellationToken ct = default) =>
        (await (await _http.PostAsJsonAsync("/orders", new { customerId, sku }, ct))
            .Content.ReadFromJsonAsync<Order>(cancellationToken: ct))!;

    public Task DispatchAsync(string orderId, CancellationToken ct = default) =>
        _http.PostAsync($"/orders/{orderId}/dispatch", null, ct);

    public async Task<Order> GetOrderAsync(string orderId, CancellationToken ct = default) =>
        (await _http.GetFromJsonAsync<Order>($"/orders/{orderId}", ct))!;

    public async Task<CancellationResult> CancelOrderAsync(string orderId, string reason, CancellationToken ct = default) =>
        (await (await _http.PostAsJsonAsync($"/orders/{orderId}/cancellation", new { reason }, ct))
            .Content.ReadFromJsonAsync<CancellationResult>(cancellationToken: ct))!;

    public async Task<decimal> GetStoreCreditAsync(string customerId, CancellationToken ct = default) =>
        await _http.GetFromJsonAsync<decimal>($"/customers/{customerId}/store-credit", ct);
}

public sealed record Order(string Id, string Status, decimal Total);

public sealed record CancellationResult(bool Accepted, string? Reason, decimal RefundedAsStoreCredit);
