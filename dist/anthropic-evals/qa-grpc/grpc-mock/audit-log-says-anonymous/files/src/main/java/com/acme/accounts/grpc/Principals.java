package com.acme.accounts.grpc;

import io.grpc.Context;

public final class Principals {
  public static final Context.Key<Principal> KEY = Context.key("principal");

  private Principals() {}
}
