namespace Billing;

public static class InvoiceCalculator
{
    // Supported billing currencies.
    public static readonly string[] Currencies = { "USD", "EUR", "GBP", "CHF", "JPY" };

    public static decimal Total(Customer customer, decimal net, decimal taxRate)
    {
        var currency = customer.PreferredCurrency ?? "USD";
        var gross = customer.IsTaxExempt ? net : net * (1 + taxRate);
        return currency switch
        {
            "JPY" => Math.Round(gross, 0, MidpointRounding.AwayFromZero),
            "CHF" => Math.Round(gross * 20, MidpointRounding.AwayFromZero) / 20, // 0.05 steps
            _ => Math.Round(gross, 2, MidpointRounding.AwayFromZero),
        };
    }
}
