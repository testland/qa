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
