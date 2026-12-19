# Set up the Payments acceptance tests the way the Orders team did

## Problem Description

We're adding acceptance tests for the Payments service. The Orders team has had
theirs running for a couple of years and we want both teams to work the same
way, so I copied the relevant parts of their test project into `reference/` to
use as the template: the project file, its config, and one of their step classes.

Our product owner already wrote `tests/Payments.Specs/Features/Refunds.feature`.
The client the tests should drive is `src/Payments.Client/PaymentsClient.cs`.

## Output Specification

- Create `tests/Payments.Specs/Payments.Specs.csproj`, set up like the reference
  project, referencing `src/Payments.Client/Payments.Client.csproj`.
- Add whatever config file the project needs.
- Add step bindings under `tests/Payments.Specs/Steps/` for every line of
  `Refunds.feature`, driving `PaymentsClient`. Assertions may use FluentAssertions,
  as Orders does.
- It must build and run with `dotnet test` in CI like the Orders project does.

## Input Files

Extract the following files before beginning.

=============== FILE: reference/Orders.Specs/Orders.Specs.csproj ===============
<Project Sdk="Microsoft.NET.Sdk">

  <PropertyGroup>
    <TargetFramework>net8.0</TargetFramework>
    <Nullable>enable</Nullable>
    <IsPackable>false</IsPackable>
  </PropertyGroup>

  <ItemGroup>
    <PackageReference Include="Microsoft.NET.Test.Sdk" Version="17.11.1" />
    <PackageReference Include="SpecFlow.xUnit" Version="3.9.74" />
    <PackageReference Include="SpecFlow.Tools.MsBuild.Generation" Version="3.9.74" />
    <PackageReference Include="xunit" Version="2.9.2" />
    <PackageReference Include="xunit.runner.visualstudio" Version="2.8.2" />
    <PackageReference Include="FluentAssertions" Version="6.12.1" />
  </ItemGroup>

  <ItemGroup>
    <ProjectReference Include="..\..\src\Orders.Client\Orders.Client.csproj" />
  </ItemGroup>

</Project>

=============== FILE: reference/Orders.Specs/specflow.json ===============
{
  "language": { "feature": "en-GB" },
  "bindingCulture": { "name": "en-GB" }
}

=============== FILE: reference/Orders.Specs/Steps/PlaceOrderSteps.cs ===============
using FluentAssertions;
using Orders.Client;
using TechTalk.SpecFlow;

namespace Orders.Specs.Steps;

[Binding]
public class PlaceOrderSteps
{
    private readonly OrdersClient _client = new(TestConfig.OrdersBaseUrl);
    private OrderResult? _result;

    [Given(@"customer ""(.*)"" has an empty basket")]
    public void GivenEmptyBasket(string customerId)
    {
        _client.ClearBasketAsync(customerId).Wait();
    }

    [When(@"customer ""(.*)"" orders (\d+) of ""(.*)""")]
    public void WhenCustomerOrders(string customerId, int quantity, string sku)
    {
        _result = _client.PlaceOrderAsync(customerId, sku, quantity).Result;
    }

    [Then(@"the order is accepted")]
    public void ThenTheOrderIsAccepted()
    {
        _result!.Status.Should().Be("accepted");
    }
}

=============== FILE: src/Payments.Client/PaymentsClient.cs ===============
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

=============== FILE: tests/Payments.Specs/Features/Refunds.feature ===============
Feature: Refunds

  Background:
    Given a captured payment of 80.00 for order "ORD-5001"

  Scenario: A partial refund is accepted
    When 30.00 is refunded
    Then the refund is accepted
    And the payment shows 30.00 refunded

  Scenario: Refunding more than was captured is refused
    When 95.00 is refunded
    Then the refund is refused with "amount exceeds captured total"

  Scenario: Two partial refunds cannot exceed the capture
    Given 50.00 has already been refunded
    When 40.00 is refunded
    Then the refund is refused with "amount exceeds captured total"
