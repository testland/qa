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
