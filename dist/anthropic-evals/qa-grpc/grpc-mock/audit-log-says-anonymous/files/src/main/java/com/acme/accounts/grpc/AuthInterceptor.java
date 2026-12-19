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
