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
