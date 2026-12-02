# Invoice desktop tests: pull the UI plumbing out of the test bodies

## Problem Description

The WPF invoicing client has a small FlaUI + xUnit suite in `Tests/`. Every
test finds its controls inline with `FindFirstDescendant(cf =>
cf.ByAutomationId(...))`, so the AutomationId strings are repeated across all
three tests, and the bodies are long enough that nobody reviews them properly.
The client team is renaming a batch of AutomationIds next sprint as part of an
accessibility pass, and we do not want to hunt through every test again.

The web team already structures its UI tests around per-page classes and wants
the desktop suite to follow the same idea, so a test reads as the scenario and
the mechanics live in one place per screen.

`AppFixture` (launch and teardown) is fine as it is.

## Output Specification

1. Create the classes that model the client's screens and dialogs under
   `Tests/Screens/`.
2. Rewrite `Tests/InvoiceTests.cs` so the three tests use them and contain no
   AutomationId strings or `FindFirstDescendant` calls.
3. Keep every check the three tests make today.
4. Do not change `Tests/AppFixture.cs`.

There is no Windows machine in this environment, so the code will not be
compiled here; write it as you would for review.

## Input Files

Extract the following files before beginning.

=============== FILE: Tests/AppFixture.cs ===============
using System;
using FlaUI.Core;
using FlaUI.UIA3;

namespace Invoicing.UiTests;

public sealed class AppFixture : IDisposable
{
    public Application App { get; }
    public UIA3Automation Automation { get; } = new();

    public AppFixture()
    {
        App = Application.Launch(@"..\..\..\..\Invoicing.Client\bin\Release\Invoicing.Client.exe");
    }

    public void Dispose()
    {
        App.Close();
        Automation.Dispose();
        App.Dispose();
    }
}

=============== FILE: Tests/InvoiceTests.cs ===============
using System.Threading;
using FlaUI.Core.AutomationElements;
using Xunit;

namespace Invoicing.UiTests;

public class InvoiceTests : IClassFixture<AppFixture>
{
    private readonly AppFixture _fx;
    public InvoiceTests(AppFixture fx) => _fx = fx;

    private Window Main() => _fx.App.GetMainWindow(_fx.Automation);

    [Fact]
    public void Signs_in_and_lands_on_the_invoice_list()
    {
        var window = Main();
        window.FindFirstDescendant(cf => cf.ByAutomationId("UserName")).AsTextBox().Enter("clerk01");
        window.FindFirstDescendant(cf => cf.ByAutomationId("Password")).AsTextBox().Enter("ledger-77");
        window.FindFirstDescendant(cf => cf.ByAutomationId("SignInButton")).AsButton().Invoke();
        Thread.Sleep(3000); // invoice list takes a while to load

        Assert.Equal("Invoices", Main().Title);
        Assert.NotNull(Main().FindFirstDescendant(cf => cf.ByAutomationId("InvoiceGrid")));
    }

    [Fact]
    public void New_invoice_totals_two_line_items()
    {
        var window = Main();
        window.FindFirstDescendant(cf => cf.ByAutomationId("UserName")).AsTextBox().Enter("clerk01");
        window.FindFirstDescendant(cf => cf.ByAutomationId("Password")).AsTextBox().Enter("ledger-77");
        window.FindFirstDescendant(cf => cf.ByAutomationId("SignInButton")).AsButton().Invoke();
        Thread.Sleep(3000);

        Main().FindFirstDescendant(cf => cf.ByAutomationId("NewInvoiceButton")).AsButton().Invoke();
        Thread.Sleep(1500); // editor opens

        foreach (var (desc, qty, price) in new[] { ("Consulting", "3", "120.00"), ("Travel", "1", "85.50") })
        {
            Main().FindFirstDescendant(cf => cf.ByAutomationId("AddLineButton")).AsButton().Invoke();
            Thread.Sleep(1000); // "Add line item" modal
            var dialog = Main().ModalWindows[0];
            dialog.FindFirstDescendant(cf => cf.ByAutomationId("LineDescription")).AsTextBox().Enter(desc);
            dialog.FindFirstDescendant(cf => cf.ByAutomationId("LineQuantity")).AsTextBox().Enter(qty);
            dialog.FindFirstDescendant(cf => cf.ByAutomationId("LineUnitPrice")).AsTextBox().Enter(price);
            dialog.FindFirstDescendant(cf => cf.ByAutomationId("LineOkButton")).AsButton().Invoke();
            Thread.Sleep(500);
        }

        var total = Main().FindFirstDescendant(cf => cf.ByAutomationId("InvoiceTotal")).AsLabel().Text;
        Assert.Equal("445.50", total);
    }

    [Fact]
    public void Line_item_dialog_rejects_a_zero_quantity()
    {
        var window = Main();
        window.FindFirstDescendant(cf => cf.ByAutomationId("UserName")).AsTextBox().Enter("clerk01");
        window.FindFirstDescendant(cf => cf.ByAutomationId("Password")).AsTextBox().Enter("ledger-77");
        window.FindFirstDescendant(cf => cf.ByAutomationId("SignInButton")).AsButton().Invoke();
        Thread.Sleep(3000);

        Main().FindFirstDescendant(cf => cf.ByAutomationId("NewInvoiceButton")).AsButton().Invoke();
        Thread.Sleep(1500);
        Main().FindFirstDescendant(cf => cf.ByAutomationId("AddLineButton")).AsButton().Invoke();
        Thread.Sleep(1000);

        var dialog = Main().ModalWindows[0];
        dialog.FindFirstDescendant(cf => cf.ByAutomationId("LineDescription")).AsTextBox().Enter("Consulting");
        dialog.FindFirstDescendant(cf => cf.ByAutomationId("LineQuantity")).AsTextBox().Enter("0");
        dialog.FindFirstDescendant(cf => cf.ByAutomationId("LineOkButton")).AsButton().Invoke();

        var error = dialog.FindFirstDescendant(cf => cf.ByAutomationId("LineValidationMessage")).AsLabel().Text;
        Assert.Equal("Quantity must be at least 1", error);
        Assert.True(dialog.IsAvailable);
    }
}
