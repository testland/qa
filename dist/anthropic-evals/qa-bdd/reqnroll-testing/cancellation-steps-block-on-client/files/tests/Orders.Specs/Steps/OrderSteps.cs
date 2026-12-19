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
