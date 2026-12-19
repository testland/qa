# Returns scenarios fail on the sign-in step since the Reqnroll move

## Problem Description

Last sprint we moved `tests/Returns.Specs` from SpecFlow to Reqnroll. The plan was
to move `tests/Orders.Specs` and the shared sign-in steps in `tests/Shared.Steps`
"later". Since then every Returns scenario fails on its first line, the sign-in
step (see `ci-output.txt`); Orders is still green.

Both test projects use the sign-in bindings from `Shared.Steps`, and we don't want
two copies of them: the sign-in flow changes often and we have been bitten by
copies drifting before.

## Output Specification

- Get both `Returns.Specs` and `Orders.Specs` green again with one copy of the
  sign-in bindings.
- Change whatever project files, configs and C# files you think are right; deliver
  the final content of every file you change or add.
- Do not delete, skip or reword any scenario.
- In your answer, explain what you changed and what state each project is in
  afterwards.

## Input Files

Extract the following files before beginning.

=============== FILE: tests/Shared.Steps/Shared.Steps.csproj ===============
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <TargetFramework>net8.0</TargetFramework>
    <Nullable>enable</Nullable>
  </PropertyGroup>
  <ItemGroup>
    <PackageReference Include="SpecFlow" Version="3.9.74" />
  </ItemGroup>
  <ItemGroup>
    <ProjectReference Include="..\..\src\Shop.Client\Shop.Client.csproj" />
  </ItemGroup>
</Project>

=============== FILE: tests/Shared.Steps/SignInSteps.cs ===============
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

=============== FILE: tests/Orders.Specs/Orders.Specs.csproj ===============
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <TargetFramework>net8.0</TargetFramework>
    <IsPackable>false</IsPackable>
  </PropertyGroup>
  <ItemGroup>
    <PackageReference Include="Microsoft.NET.Test.Sdk" Version="17.11.1" />
    <PackageReference Include="SpecFlow.xUnit" Version="3.9.74" />
    <PackageReference Include="SpecFlow.Tools.MsBuild.Generation" Version="3.9.74" />
    <PackageReference Include="xunit" Version="2.9.2" />
    <PackageReference Include="xunit.runner.visualstudio" Version="2.8.2" />
  </ItemGroup>
  <ItemGroup>
    <ProjectReference Include="..\Shared.Steps\Shared.Steps.csproj" />
  </ItemGroup>
</Project>

=============== FILE: tests/Orders.Specs/specflow.json ===============
{
  "stepAssemblies": [ { "assembly": "Shared.Steps" } ]
}

=============== FILE: tests/Orders.Specs/Steps/OrderSteps.cs ===============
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

=============== FILE: tests/Returns.Specs/Returns.Specs.csproj ===============
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <TargetFramework>net8.0</TargetFramework>
    <IsPackable>false</IsPackable>
  </PropertyGroup>
  <ItemGroup>
    <PackageReference Include="Microsoft.NET.Test.Sdk" Version="17.11.1" />
    <PackageReference Include="Reqnroll.xUnit" Version="3.3.4" />
    <PackageReference Include="xunit" Version="2.9.2" />
    <PackageReference Include="xunit.runner.visualstudio" Version="2.8.2" />
  </ItemGroup>
  <ItemGroup>
    <ProjectReference Include="..\Shared.Steps\Shared.Steps.csproj" />
  </ItemGroup>
</Project>

=============== FILE: tests/Returns.Specs/reqnroll.json ===============
{
  "bindingAssemblies": [ { "assembly": "Shared.Steps" } ]
}

=============== FILE: tests/Returns.Specs/Steps/ReturnSteps.cs ===============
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

=============== FILE: tests/Returns.Specs/Features/Returns.feature ===============
Feature: Returns

  Scenario: A delivered order can be returned
    Given the customer "C-1001" is signed in
    When they return order "ORD-2001"
    Then the return is accepted

=============== FILE: ci-output.txt ===============
$ dotnet test tests/Orders.Specs
Passed!  - Failed: 0, Passed: 14, Skipped: 0, Total: 14

$ dotnet test tests/Returns.Specs
  Failed Returns.Specs.Features.ReturnsFeature.ADeliveredOrderCanBeReturned
  Error Message:
   No matching step definition found for one or more steps.
  Given the customer "C-1001" is signed in
  -> No matching step definition found for the step.

Failed!  - Failed: 9, Passed: 0, Skipped: 0, Total: 9
