# Security controls - Marketplace API

| Control | Mechanism | Value | Status |
|---|---|---|---|
| Query depth limit | graphql-depth-limit | 8 | live since 2.9 |
| Query cost limit | graphql-armor cost-limit | 1000 | live since 2.9 |
| Introspection | Apollo `introspection` option | off in production | live |
