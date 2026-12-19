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
