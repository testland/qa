package com.acme.accounts.grpc;

public interface AuditLog {
  void record(String principalId, String fullMethodName);
}
