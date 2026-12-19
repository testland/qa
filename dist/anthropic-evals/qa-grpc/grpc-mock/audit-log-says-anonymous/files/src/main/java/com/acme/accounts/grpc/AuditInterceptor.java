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
