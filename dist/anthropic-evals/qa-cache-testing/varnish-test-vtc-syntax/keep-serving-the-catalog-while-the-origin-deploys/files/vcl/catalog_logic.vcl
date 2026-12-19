sub vcl_recv {
  if (req.url !~ "^/api/catalog/") {
    return (pass);
  }
}

sub vcl_backend_response {
  if (bereq.url ~ "^/api/catalog/" && !beresp.http.Cache-Control) {
    set beresp.ttl = 10m;
  }
  set beresp.grace = 0s;
}
