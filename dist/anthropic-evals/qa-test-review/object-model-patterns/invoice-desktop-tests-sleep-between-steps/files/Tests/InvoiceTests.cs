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
