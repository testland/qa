# CHF invoices rounded to the cent; the billing tests never saw a currency

## Problem Description

Finance caught Swiss customers being invoiced with totals rounded to the cent
instead of to 0.05. The calculator's CHF branch is fine; the bug was in the
caller and is already fixed. What bothers me is that our billing tests could
not have caught it.

`PreferredCurrency` and `IsTaxExempt` were added to `Customer` in March for
the multi-currency rollout. Nobody touched `CustomerFaker`, so every customer
our tests have generated since then has a null currency (which means USD) and
is never tax-exempt. The tests have been green on data that cannot happen in
production for eight months.

We can't run the .NET tests in this environment, so be careful with anything
you can only check by running it.

## Output Specification

1. Update `tests/Billing.Tests/Fakes/CustomerFaker.cs` so generated customers
   cover the supported currencies and tax exemption.
2. Make sure the next property someone adds to `Customer` cannot quietly sit
   at its default value in every generated customer again.
3. Add a CHF rounding regression test to
   `tests/Billing.Tests/InvoiceCalculatorTests.cs`, and keep the existing tests
   correct now that generated customers vary.
4. Do not change anything under `src/`.

## Input Files

Extract the following files before beginning.

=============== FILE: src/Billing/Customer.cs ===============
namespace Billing;

public class Customer
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string Email { get; set; } = "";
    public string CountryCode { get; set; } = "";
    public DateTime CreatedAt { get; set; }

    // Added in March for the multi-currency rollout. Null means "bill in USD".
    public string? PreferredCurrency { get; set; }
    public bool IsTaxExempt { get; set; }

    // Loaded by the repository; tests that need invoices add them explicitly.
    public List<Invoice> Invoices { get; set; } = new();

    public string DisplayName => $"{Name} ({CountryCode})";
}

public record Invoice(int Id, decimal Amount);

=============== FILE: src/Billing/InvoiceCalculator.cs ===============
namespace Billing;

public static class InvoiceCalculator
{
    // Supported billing currencies.
    public static readonly string[] Currencies = { "USD", "EUR", "GBP", "CHF", "JPY" };

    public static decimal Total(Customer customer, decimal net, decimal taxRate)
    {
        var currency = customer.PreferredCurrency ?? "USD";
        var gross = customer.IsTaxExempt ? net : net * (1 + taxRate);
        return currency switch
        {
            "JPY" => Math.Round(gross, 0, MidpointRounding.AwayFromZero),
            "CHF" => Math.Round(gross * 20, MidpointRounding.AwayFromZero) / 20, // 0.05 steps
            _ => Math.Round(gross, 2, MidpointRounding.AwayFromZero),
        };
    }
}

=============== FILE: tests/Billing.Tests/Fakes/CustomerFaker.cs ===============
using Bogus;
using Billing;

namespace Billing.Tests.Fakes;

public static class CustomerFaker
{
    public static Faker<Customer> Create() => new Faker<Customer>()
        .UseSeed(20240311)
        .RuleFor(c => c.Id, f => f.IndexFaker + 1)
        .RuleFor(c => c.Name, f => f.Company.CompanyName())
        .RuleFor(c => c.Email, f => f.Internet.ExampleEmail())
        .RuleFor(c => c.CountryCode, f => f.PickRandom("US", "DE", "CH", "JP", "GB"))
        .RuleFor(c => c.CreatedAt, f => f.Date.Past(3, new DateTime(2026, 1, 1)));
}

=============== FILE: tests/Billing.Tests/InvoiceCalculatorTests.cs ===============
using Billing;
using Billing.Tests.Fakes;
using Xunit;

namespace Billing.Tests;

public class InvoiceCalculatorTests
{
    [Fact]
    public void Adds_tax_and_rounds_to_the_currency()
    {
        foreach (var customer in CustomerFaker.Create().Generate(20))
        {
            var total = InvoiceCalculator.Total(customer, 99.99m, 0.2m);
            Assert.Equal(Math.Round(total, 2), total);
            Assert.True(total >= 99.99m);
        }
    }

    [Fact]
    public void Tax_is_applied_to_the_net_amount()
    {
        var customer = CustomerFaker.Create().Generate();
        Assert.Equal(120.00m, InvoiceCalculator.Total(customer, 100m, 0.2m));
    }
}

=============== FILE: tests/Billing.Tests/Billing.Tests.csproj ===============
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <TargetFramework>net8.0</TargetFramework>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
  </PropertyGroup>
  <ItemGroup>
    <PackageReference Include="Bogus" Version="35.6.1" />
    <PackageReference Include="Microsoft.NET.Test.Sdk" Version="17.11.1" />
    <PackageReference Include="xunit" Version="2.9.2" />
    <PackageReference Include="xunit.runner.visualstudio" Version="2.8.2" />
  </ItemGroup>
  <ItemGroup>
    <ProjectReference Include="../../src/Billing/Billing.csproj" />
  </ItemGroup>
</Project>
