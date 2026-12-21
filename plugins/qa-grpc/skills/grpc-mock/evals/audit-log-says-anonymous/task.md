# Every audit row says principal=anonymous since the server wiring refactor

## Problem Description

The accounts gRPC server has two server interceptors: `AuthInterceptor`
checks the bearer token and puts the caller's principal into the gRPC
`Context`, and `AuditInterceptor` writes one audit row per call with that
principal. PR #812 moved the interceptor registration out of `AccountsServer`
into `ServerWiring` so the admin server can reuse it.

Since #812 shipped, every audit row has `principal=anonymous`, and calls that
were rejected with UNAUTHENTICATED also show up in the audit table.
Compliance needs two things: only authenticated calls are audited, and every
audited call carries the caller's principal. Both interceptors still pass
their own unit tests.

JUnit 4, Mockito and `io.grpc:grpc-testing` (in-process transport,
`GrpcCleanupRule`) are on the test classpath. There is no JVM in this
sandbox, so you won't be able to run the tests here; CI runs them.

## Output Specification

- Fix the cause in `src/main/java`.
- Add tests under `src/test/java/com/acme/accounts/grpc/` that fail on the
  code as it is today and pass after your fix, plus unit tests for
  `AuthInterceptor`'s rejection path.
- Explain the root cause in two or three sentences in your answer.

## Input Files

Extract the following files before beginning.

=============== FILE: src/main/java/com/acme/accounts/grpc/ServerWiring.java ===============
package com.acme.accounts.grpc;

import io.grpc.BindableService;
import io.grpc.ServerInterceptors;
import io.grpc.ServerServiceDefinition;

public final class ServerWiring {
  private ServerWiring() {}

  /** Auth runs first, then audit, so audit sees the authenticated principal. */
  public static ServerServiceDefinition wire(
      BindableService service, AuthInterceptor auth, AuditInterceptor audit) {
    return ServerInterceptors.intercept(service, auth, audit);
  }
}

=============== FILE: src/main/java/com/acme/accounts/grpc/AuthInterceptor.java ===============
package com.acme.accounts.grpc;

import io.grpc.*;

public final class AuthInterceptor implements ServerInterceptor {
  static final Metadata.Key<String> AUTHORIZATION =
      Metadata.Key.of("authorization", Metadata.ASCII_STRING_MARSHALLER);

  private final TokenVerifier verifier;

  public AuthInterceptor(TokenVerifier verifier) {
    this.verifier = verifier;
  }

  @Override
  public <ReqT, RespT> ServerCall.Listener<ReqT> interceptCall(
      ServerCall<ReqT, RespT> call, Metadata headers, ServerCallHandler<ReqT, RespT> next) {
    String header = headers.get(AUTHORIZATION);
    Principal principal =
        header != null && header.startsWith("Bearer ")
            ? verifier.verify(header.substring("Bearer ".length()))
            : null;
    if (principal == null) {
      call.close(Status.UNAUTHENTICATED.withDescription("missing or invalid token"), new Metadata());
      return new ServerCall.Listener<ReqT>() {};
    }
    Context ctx = Context.current().withValue(Principals.KEY, principal);
    return Contexts.interceptCall(ctx, call, headers, next);
  }
}

=============== FILE: src/main/java/com/acme/accounts/grpc/AuditInterceptor.java ===============
package com.acme.accounts.grpc;

import io.grpc.*;

public final class AuditInterceptor implements ServerInterceptor {
  private final AuditLog auditLog;

  public AuditInterceptor(AuditLog auditLog) {
    this.auditLog = auditLog;
  }

  @Override
  public <ReqT, RespT> ServerCall.Listener<ReqT> interceptCall(
      ServerCall<ReqT, RespT> call, Metadata headers, ServerCallHandler<ReqT, RespT> next) {
    Principal p = Principals.KEY.get();
    auditLog.record(p == null ? "anonymous" : p.id(), call.getMethodDescriptor().getFullMethodName());
    return next.startCall(call, headers);
  }
}

=============== FILE: src/main/java/com/acme/accounts/grpc/Principals.java ===============
package com.acme.accounts.grpc;

import io.grpc.Context;

public final class Principals {
  public static final Context.Key<Principal> KEY = Context.key("principal");

  private Principals() {}
}

=============== FILE: src/main/java/com/acme/accounts/grpc/Principal.java ===============
package com.acme.accounts.grpc;

public record Principal(String id) {}

=============== FILE: src/main/java/com/acme/accounts/grpc/TokenVerifier.java ===============
package com.acme.accounts.grpc;

/** Returns the principal for a valid token, or null. */
public interface TokenVerifier {
  Principal verify(String token);
}

=============== FILE: src/main/java/com/acme/accounts/grpc/AuditLog.java ===============
package com.acme.accounts.grpc;

public interface AuditLog {
  void record(String principalId, String fullMethodName);
}

=============== FILE: src/test/java/com/acme/accounts/grpc/AuditInterceptorTest.java ===============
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
