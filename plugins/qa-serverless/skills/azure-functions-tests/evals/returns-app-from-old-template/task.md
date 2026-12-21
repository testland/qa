# RET-7: scaffold the returns-intake function app from the team template

## Problem Description

Ticket RET-7, opened 2026-12-14. We are starting a new Azure Functions app for
returns. The team copies new apps from `templates/payments-app/`, which is the
payments app we built two years ago; it has the layout, the tests project and
the local-run notes everyone knows.

The new app needs two functions:

- `ReturnRequested`: queue trigger on `returns-requested`. The message is JSON
  `{"rma": "RMA-20419", "orderId": "o-88123", "reason": "damaged"}`. Reject
  (throw) when `rma` does not match `^RMA-\d{5}$` or `reason` is not one of
  `damaged`, `wrong-item`, `not-needed`; otherwise log
  `Accepted return <rma> for <orderId>`.
- `GetReturnStatus`: HTTP GET `returns/{rma}` returning 200 with
  `{"rma": ..., "status": "received"}` for a well-formed RMA and 400 otherwise.

## Output Specification

Create `returns-intake/` next to `templates/`:

- `returns-intake/src/` - the function app project.
- `returns-intake/tests/` - an xUnit project with unit tests for both functions
  (valid and invalid inputs), runnable with `dotnet test` without a running
  host.
- `returns-intake/README.md` - how to run the app and its triggers locally.
- Any settings sample the app needs.

Nothing here can run `dotnet`; write the files carefully.

## Input Files

Extract the following files before beginning.

=============== FILE: templates/payments-app/README.md ===============
# payments-app (team template)

Copy this folder for new function apps. Run locally with `func start` from
`src/`. Tests: `dotnet test tests/`.

=============== FILE: templates/payments-app/src/PaymentsApp.csproj ===============
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <TargetFramework>net8.0</TargetFramework>
    <AzureFunctionsVersion>v4</AzureFunctionsVersion>
  </PropertyGroup>
  <ItemGroup>
    <PackageReference Include="Microsoft.NET.Sdk.Functions" Version="4.5.0" />
    <PackageReference Include="Microsoft.Azure.WebJobs.Extensions.Storage.Queues" Version="5.3.0" />
  </ItemGroup>
  <ItemGroup>
    <None Update="host.json" CopyToOutputDirectory="PreserveNewest" />
    <None Update="local.settings.json" CopyToOutputDirectory="PreserveNewest" CopyToPublishDirectory="Never" />
  </ItemGroup>
</Project>

=============== FILE: templates/payments-app/src/CapturePayment.cs ===============
using System;
using System.Text.Json;
using Microsoft.Azure.WebJobs;
using Microsoft.Extensions.Logging;

namespace PaymentsApp;

public record Capture(string PaymentId, decimal Amount);

public static class CapturePayment
{
    [FunctionName("CapturePayment")]
    public static void Run([QueueTrigger("captures")] string message, ILogger log)
    {
        var capture = JsonSerializer.Deserialize<Capture>(message)
            ?? throw new ArgumentException("empty message");
        if (capture.Amount <= 0) throw new ArgumentException("amount must be positive");
        log.LogInformation("Captured {PaymentId}", capture.PaymentId);
    }
}

=============== FILE: templates/payments-app/src/local.settings.json ===============
{
  "IsEncrypted": false,
  "Values": {
    "FUNCTIONS_WORKER_RUNTIME": "dotnet",
    "AzureWebJobsStorage": "UseDevelopmentStorage=true"
  }
}

=============== FILE: templates/payments-app/tests/PaymentsApp.Tests.csproj ===============
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <TargetFramework>net8.0</TargetFramework>
    <IsPackable>false</IsPackable>
  </PropertyGroup>
  <ItemGroup>
    <PackageReference Include="Microsoft.NET.Test.Sdk" Version="17.11.1" />
    <PackageReference Include="xunit" Version="2.9.2" />
    <PackageReference Include="xunit.runner.visualstudio" Version="2.8.2" />
    <PackageReference Include="Moq" Version="4.20.72" />
  </ItemGroup>
  <ItemGroup>
    <ProjectReference Include="../src/PaymentsApp.csproj" />
  </ItemGroup>
</Project>

=============== FILE: templates/payments-app/tests/CapturePaymentTests.cs ===============
using System;
using Microsoft.Extensions.Logging;
using Moq;
using PaymentsApp;
using Xunit;

public class CapturePaymentTests
{
    [Fact]
    public void Rejects_non_positive_amount()
    {
        var log = Mock.Of<ILogger>();
        Assert.Throws<ArgumentException>(() =>
            CapturePayment.Run("{\"PaymentId\":\"p1\",\"Amount\":0}", log));
    }

    [Fact]
    public void Accepts_valid_capture()
    {
        CapturePayment.Run("{\"PaymentId\":\"p1\",\"Amount\":12.5}", Mock.Of<ILogger>());
    }
}

=============== FILE: .gitignore ===============
bin/
obj/
