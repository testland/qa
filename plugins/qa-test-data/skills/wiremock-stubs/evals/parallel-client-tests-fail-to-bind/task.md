# Client tests fail to bind since parallel test execution was turned on

## Problem Description

Last week we enabled JUnit's parallel execution for test classes to bring the
build under ten minutes. Since then roughly every other CI run fails in either
`RatesClientTest` or `AlertsClientTest` with:

```
com.github.tomakehurst.wiremock.common.FatalStartupException:
  java.lang.RuntimeException: java.io.IOException: Failed to bind to /0.0.0.0:8089
```

Run one at a time they pass. We are about to add stub-backed tests for ten or
so more clients, starting with `PayoutsClient`, which has none yet, so whatever
fix goes in is the pattern every new test class will copy.

## Output Specification

- Fix `RatesClientTest`, `AlertsClientTest` and `TestEndpoints` so the bind
  failures cannot happen, keeping class-level parallel execution as it is
  configured.
- Add `src/test/java/com/example/fx/PayoutsClientTest.java` covering
  `PayoutsClient.quote()`.
- Keep every existing test method and assertion.
- Do not change anything under `src/main`.

## Input Files

Extract the following files before beginning.

=============== FILE: src/test/resources/junit-platform.properties ===============
junit.jupiter.execution.parallel.enabled = true
junit.jupiter.execution.parallel.mode.default = same_thread
junit.jupiter.execution.parallel.mode.classes.default = concurrent

=============== FILE: src/main/java/com/example/fx/RatesClient.java ===============
package com.example.fx;

import java.io.IOException;
import java.math.BigDecimal;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

public class RatesClient {
    private final HttpClient http = HttpClient.newHttpClient();
    private final String baseUrl;

    public RatesClient(String baseUrl) { this.baseUrl = baseUrl; }

    public BigDecimal rate(String from, String to) throws IOException, InterruptedException {
        HttpRequest req = HttpRequest.newBuilder(URI.create(baseUrl + "/v1/rates?from=" + from + "&to=" + to)).GET().build();
        String body = http.send(req, HttpResponse.BodyHandlers.ofString()).body();
        return new BigDecimal(body.replaceAll(".*\"rate\"\\s*:\\s*\"([0-9.]+)\".*", "$1").trim());
    }
}

=============== FILE: src/main/java/com/example/fx/AlertsClient.java ===============
package com.example.fx;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

public class AlertsClient {
    private final HttpClient http = HttpClient.newHttpClient();
    private final String baseUrl;

    public AlertsClient(String baseUrl) { this.baseUrl = baseUrl; }

    public int createAlert(String pair, String threshold) throws IOException, InterruptedException {
        String json = "{\"pair\":\"" + pair + "\",\"threshold\":\"" + threshold + "\"}";
        HttpRequest req = HttpRequest.newBuilder(URI.create(baseUrl + "/v1/alerts"))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(json)).build();
        return http.send(req, HttpResponse.BodyHandlers.ofString()).statusCode();
    }
}

=============== FILE: src/main/java/com/example/fx/PayoutsClient.java ===============
package com.example.fx;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

public class PayoutsClient {
    private final HttpClient http = HttpClient.newHttpClient();
    private final String baseUrl;

    public PayoutsClient(String baseUrl) { this.baseUrl = baseUrl; }

    /** Returns the quote id; the fee is computed by the provider. */
    public String quote(long amountMinor, String currency) throws IOException, InterruptedException {
        String json = "{\"amount_minor\":" + amountMinor + ",\"currency\":\"" + currency + "\"}";
        HttpRequest req = HttpRequest.newBuilder(URI.create(baseUrl + "/v1/payout-quotes"))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(json)).build();
        String body = http.send(req, HttpResponse.BodyHandlers.ofString()).body();
        return body.replaceAll(".*\"quote_id\"\\s*:\\s*\"([^\"]+)\".*", "$1").trim();
    }
}

=============== FILE: src/test/java/com/example/fx/TestEndpoints.java ===============
package com.example.fx;

final class TestEndpoints {
    static final int STUB_PORT = 8089;
    static final String STUB_BASE_URL = "http://localhost:" + STUB_PORT;

    private TestEndpoints() {
    }
}

=============== FILE: src/test/java/com/example/fx/RatesClientTest.java ===============
package com.example.fx;

import static com.github.tomakehurst.wiremock.client.WireMock.*;
import static org.junit.jupiter.api.Assertions.assertEquals;

import com.github.tomakehurst.wiremock.junit5.WireMockTest;
import java.math.BigDecimal;
import org.junit.jupiter.api.Test;

@WireMockTest(httpPort = TestEndpoints.STUB_PORT)
class RatesClientTest {

    private final RatesClient client = new RatesClient(TestEndpoints.STUB_BASE_URL);

    @Test
    void readsTheRateForAPair() throws Exception {
        stubFor(get(urlPathEqualTo("/v1/rates"))
                .withQueryParam("from", equalTo("GBP"))
                .withQueryParam("to", equalTo("EUR"))
                .willReturn(okJson("{\"rate\": \"1.1734\"}")));

        assertEquals(new BigDecimal("1.1734"), client.rate("GBP", "EUR"));
        verify(1, getRequestedFor(urlPathEqualTo("/v1/rates")));
    }
}

=============== FILE: src/test/java/com/example/fx/AlertsClientTest.java ===============
package com.example.fx;

import static com.github.tomakehurst.wiremock.client.WireMock.*;
import static org.junit.jupiter.api.Assertions.assertEquals;

import com.github.tomakehurst.wiremock.junit5.WireMockTest;
import org.junit.jupiter.api.Test;

@WireMockTest(httpPort = TestEndpoints.STUB_PORT)
class AlertsClientTest {

    private final AlertsClient client = new AlertsClient(TestEndpoints.STUB_BASE_URL);

    @Test
    void createsAnAlert() throws Exception {
        stubFor(post(urlEqualTo("/v1/alerts")).willReturn(status(201)));

        assertEquals(201, client.createAlert("GBP/EUR", "1.20"));
        verify(postRequestedFor(urlEqualTo("/v1/alerts"))
                .withRequestBody(matchingJsonPath("$.pair", equalTo("GBP/EUR"))));
    }
}
