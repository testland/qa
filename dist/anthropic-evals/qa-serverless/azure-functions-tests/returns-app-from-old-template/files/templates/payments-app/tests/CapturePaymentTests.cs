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
