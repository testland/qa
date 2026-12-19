using Orders.Client;

namespace Orders.Specs.Support;

// Injected into every step class; one instance per scenario.
public class OrderContext
{
    public OrdersClient Client { get; } = new(new Uri("http://localhost:5080"));
    public string? CustomerId { get; set; }
    public Order? Order { get; set; }
    public CancellationResult? Cancellation { get; set; }
}
