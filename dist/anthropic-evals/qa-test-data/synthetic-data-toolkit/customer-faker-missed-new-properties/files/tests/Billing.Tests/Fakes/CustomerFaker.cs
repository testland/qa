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
