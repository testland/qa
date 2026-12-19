package com.acme.accounts.grpc;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import io.grpc.*;
import org.junit.Test;

public class AuditInterceptorTest {
  @SuppressWarnings("unchecked")
  @Test
  public void recordsPrincipalFromContext() {
    AuditLog log = mock(AuditLog.class);
    ServerCall<Object, Object> call = mock(ServerCall.class);
    MethodDescriptor<Object, Object> md = mock(MethodDescriptor.class);
    when(md.getFullMethodName()).thenReturn("acme.accounts.v1.AccountService/GetAccount");
    when(call.getMethodDescriptor()).thenReturn(md);
    ServerCallHandler<Object, Object> next = mock(ServerCallHandler.class);

    Context.current().withValue(Principals.KEY, new Principal("u-42")).run(
        () -> new AuditInterceptor(log).interceptCall(call, new Metadata(), next));

    verify(log).record("u-42", "acme.accounts.v1.AccountService/GetAccount");
    verify(next).startCall(any(), any());
  }
}
