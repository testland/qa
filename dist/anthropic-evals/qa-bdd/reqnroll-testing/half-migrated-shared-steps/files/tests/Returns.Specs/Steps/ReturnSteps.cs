using Reqnroll;
using Shop.Client;
using Xunit;

namespace Returns.Specs.Steps;

[Binding]
public class ReturnSteps
{
    private readonly ShopSession _session;
    private ReturnResult? _result;

    public ReturnSteps(ShopSession session) => _session = session;

    [When("they return order {string}")]
    public async Task WhenTheyReturnOrder(string orderId) => _result = await _session.StartReturnAsync(orderId);

    [Then("the return is accepted")]
    public void ThenTheReturnIsAccepted() => Assert.True(_result!.Accepted);
}
