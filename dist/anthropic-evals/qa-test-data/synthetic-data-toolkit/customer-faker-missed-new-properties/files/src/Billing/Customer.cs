namespace Billing;

public class Customer
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string Email { get; set; } = "";
    public string CountryCode { get; set; } = "";
    public DateTime CreatedAt { get; set; }

    // Added in March for the multi-currency rollout. Null means "bill in USD".
    public string? PreferredCurrency { get; set; }
    public bool IsTaxExempt { get; set; }

    // Loaded by the repository; tests that need invoices add them explicitly.
    public List<Invoice> Invoices { get; set; } = new();

    public string DisplayName => $"{Name} ({CountryCode})";
}

public record Invoice(int Id, decimal Amount);
