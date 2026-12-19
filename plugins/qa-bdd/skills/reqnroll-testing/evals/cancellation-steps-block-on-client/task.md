# Bind the new order-cancellation scenarios

## Problem Description

The PO added `tests/Orders.Specs/Features/Cancellation.feature`. None of its lines
are bound yet except the ones it shares with `PlaceOrder.feature`, so the run
reports them as having no matching step definition.

The order API client already supports cancellation (`CancelOrderAsync` in
`src/Orders.Client/OrdersClient.cs`). `tests/Orders.Specs/Steps/OrderSteps.cs`
shows how the project currently binds steps and talks to the client, and
`Support/OrderContext.cs` is the per-scenario state the step classes share.

## Output Specification

- Bind every unbound line of `Cancellation.feature`, driving `OrdersClient`.
- `PlaceOrder.feature` must keep working.
- Do not change anything under `src/`.
- Deliver the final content of every file you change or add under `tests/`.

## Input Files

Extract the following files before beginning.

=============== FILE: tests/Orders.Specs/Orders.Specs.csproj ===============
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <TargetFramework>net8.0</TargetFramework>
    <Nullable>enable</Nullable>
    <IsPackable>false</IsPackable>
  </PropertyGroup>
  <ItemGroup>
    <PackageReference Include="Microsoft.NET.Test.Sdk" Version="17.11.1" />
    <PackageReference Include="Reqnroll.xUnit" Version="3.3.4" />
    <PackageReference Include="xunit" Version="2.9.2" />
    <PackageReference Include="xunit.runner.visualstudio" Version="2.8.2" />
  </ItemGroup>
  <ItemGroup>
    <ProjectReference Include="..\..\src\Orders.Client\Orders.Client.csproj" />
  </ItemGroup>
</Project>

=============== FILE: tests/Orders.Specs/Support/OrderContext.cs ===============
using Orders.Client;

namespace Orders.Specs.Support;

// Injected into every step class; one instance per scenario.
public class OrderContext
{
    public OrdersClient Client { get; } = new(new Uri("http://localhost:5080"));
    public string? CustomerId { get; set; }
    public Order? Order { get; set; }
    public CancellationResult? Cancellation { get; set; }
}

=============== FILE: tests/Orders.Specs/Steps/OrderSteps.cs ===============
using Orders.Specs.Support;
using Reqnroll;
using Xunit;

namespace Orders.Specs.Steps;

// NOTE: keep step methods synchronous. The BDD runner calls bindings
// synchronously, so block on the client rather than returning a Task.
[Binding]
public class OrderSteps
{
    private readonly OrderContext _ctx;

    public OrderSteps(OrderContext ctx) => _ctx = ctx;

    [Given(@"customer ""([^""]*)"" has placed an order for ""([^""]*)""")]
    public void GivenCustomerHasPlacedAnOrder(string customerId, string sku)
    {
        _ctx.CustomerId = customerId;
        _ctx.Order = _ctx.Client.PlaceOrderAsync(customerId, sku).GetAwaiter().GetResult();
    }

    [When(@"the order is dispatched")]
    public void WhenTheOrderIsDispatched()
    {
        _ctx.Client.DispatchAsync(_ctx.Order!.Id).GetAwaiter().GetResult();
    }

    [Then(@"the order status is ""([^""]*)""")]
    public void ThenTheOrderStatusIs(string status)
    {
        var order = _ctx.Client.GetOrderAsync(_ctx.Order!.Id).GetAwaiter().GetResult();
        Assert.Equal(status, order.Status);
    }
}

=============== FILE: src/Orders.Client/OrdersClient.cs ===============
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

=============== FILE: tests/Orders.Specs/Features/PlaceOrder.feature ===============
Feature: Place order

  Scenario: A new order waits for dispatch
    Given customer "C-1001" has placed an order for "SKU-001"
    Then the order status is "AwaitingDispatch"

=============== FILE: tests/Orders.Specs/Features/Cancellation.feature ===============
Feature: Order cancellation

  Scenario: An order awaiting dispatch can be cancelled
    Given customer "C-1001" has placed an order for "SKU-001"
    When the customer cancels the order because "ordered by mistake"
    Then the cancellation is accepted
    And the order status is "Cancelled"

  Scenario: A dispatched order cannot be cancelled
    Given customer "C-1001" has placed an order for "SKU-001"
    And the order has been dispatched
    When the customer cancels the order because "changed my mind"
    Then the cancellation is refused with "already dispatched"

  Scenario: Cancelling refunds the order total as store credit
    Given customer "C-1002" has placed an order for "SKU-001"
    When the customer cancels the order because "too slow"
    Then the customer's store credit equals the order total
