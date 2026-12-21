package com.acme.accounts.grpc;

/** Returns the principal for a valid token, or null. */
public interface TokenVerifier {
  Principal verify(String token);
}
