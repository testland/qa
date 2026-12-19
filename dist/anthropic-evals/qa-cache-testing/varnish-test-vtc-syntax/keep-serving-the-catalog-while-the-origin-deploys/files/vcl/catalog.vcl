vcl 4.1;

import std;

backend catalog {
  .host = "catalog";
  .port = "8080";
  .probe = {
    .url = "/healthz";
    .interval = 2s;
    .timeout = 1s;
    .window = 5;
    .threshold = 3;
  }
}

include "catalog_logic.vcl";
