using Shop.Client;
using TechTalk.SpecFlow;

namespace Shared.Steps;

[Binding]
public class SignInSteps
{
    private readonly ShopSession _session;

    public SignInSteps(ShopSession session) => _session = session;

    [Given(@"the customer ""(.*)"" is signed in")]
    public async Task GivenTheCustomerIsSignedIn(string customerId)
    {
        await _session.SignInAsync(customerId);
    }
}
