sub vcl_recv {
  if (req.url ~ "^/static/") {
    unset req.http.Cookie;
  }
  if (req.url ~ "^/account") {
    return (pass);
  }
}

sub vcl_backend_response {
  if (bereq.url ~ "^/static/") {
    unset beresp.http.Set-Cookie;
    set beresp.ttl = 1d;
  }
}

sub vcl_deliver {
  if (obj.hits > 0) {
    set resp.http.X-Cache = "HIT";
  } else {
    set resp.http.X-Cache = "MISS";
  }
  set resp.http.X-Cache-Hits = obj.hits;
}
