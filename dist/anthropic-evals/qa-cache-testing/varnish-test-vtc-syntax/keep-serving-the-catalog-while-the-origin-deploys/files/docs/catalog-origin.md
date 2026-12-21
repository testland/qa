# Catalog origin

- Responses carry `Cache-Control: max-age=600` (10 minutes); a few older
  endpoints send no Cache-Control, which the VCL maps to 10 minutes.
- Deploys: rolling restart, ~40 s during which connections are refused.
- Health probe: `GET /healthz`, see `vcl/catalog.vcl`.
