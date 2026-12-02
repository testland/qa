# Stub matching, response shaping, and stateful scenarios

## Stub matching

The `stubFor` DSL composes a request-matcher chain:

| Matcher                                | Purpose                                                  |
|----------------------------------------|----------------------------------------------------------|
| `get("/path")` / `post("/path")` / etc.| HTTP verb + path matcher.                                 |
| `urlPathMatching("/users/[0-9]+")`     | Regex on path.                                            |
| `withHeader("Content-Type", containing("json"))` | Header value matcher.                          |
| `withQueryParam("status", equalTo("active"))`     | Query parameter matcher.                       |
| `withRequestBody(matchingJsonPath("$[?(@.amount > 0)]"))` | JSON-path body matcher (filter expression, [request matching](https://wiremock.org/docs/request-matching/)). |
| `withCookie("session", equalTo("abc"))` | Cookie matcher.                                           |

When several stubs match a request, WireMock uses the **most recently
added** one by default, so register a catch-all first and specific
stubs after it, or set `.atPriority(n)` explicitly (1 is highest;
unset priority is 5) ([wiremock-stubbing][stubbing]).

[stubbing]: https://wiremock.org/docs/stubbing/

## Response shaping

```java
stubFor(get("/orders/42")
    .willReturn(aResponse()
        .withStatus(200)
        .withHeader("Content-Type", "application/json")
        .withBody("{\"order_id\": 42}")
        .withFixedDelay(500)               // simulate latency
        // OR
        .withChunkedDribbleDelay(5, 1000)  // simulate slow chunked transfer
    ));
```

Common helper response builders:

| Helper                                | Effect                                           |
|---------------------------------------|--------------------------------------------------|
| `ok()`                                | 200 OK with empty body.                          |
| `okJson("...")`                       | 200 + `Content-Type: application/json` + body.   |
| `notFound()`, `badRequest()`, `serverError()` | 404 / 400 / 500.                       |
| `temporaryRedirect("/new")`           | 302 + Location ([`WireMock.java`][wm-src]).      |

[wm-src]: https://github.com/wiremock/wiremock/blob/master/wiremock-core/src/main/java/com/github/tomakehurst/wiremock/client/WireMock.java

## Stateful stubs (scenarios)

For workflows that depend on prior state (e.g. "first call returns
empty cart, second call returns populated cart"):

```java
stubFor(get("/cart")
    .inScenario("Add to cart")
    .whenScenarioStateIs(STARTED)
    .willReturn(okJson("[]")));

stubFor(post("/cart/add")
    .inScenario("Add to cart")
    .whenScenarioStateIs(STARTED)
    .willSetStateTo("Added")
    .willReturn(ok()));

stubFor(get("/cart")
    .inScenario("Add to cart")
    .whenScenarioStateIs("Added")
    .willReturn(okJson("[{\"sku\":\"SKU-1\"}]")));
```
