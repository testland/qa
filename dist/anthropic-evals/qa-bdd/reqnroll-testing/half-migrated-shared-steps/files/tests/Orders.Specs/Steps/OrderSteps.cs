using Shop.Client;
using TechTalk.SpecFlow;
using Xunit;

namespace Orders.Specs.Steps;

[Binding]
public class OrderSteps
{
    private readonly ShopSession _session;
    private OrderResult? _result;

    public OrderSteps(ShopSession session) => _session = session;

    [When(@"they order ""(.*)""")]
    public async Task WhenTheyOrder(string sku) => _result = await _session.PlaceOrderAsync(sku);

    [Then(@"the order is accepted")]
    public void ThenTheOrderIsAccepted() => Assert.Equal("accepted", _result!.Status);
}
