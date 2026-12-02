# Add tests for SubscriptionClient.cancel()

## Problem Description

`SubscriptionClient.cancel()` was rewritten this sprint and has no tests yet.
It cancels a subscription at the billing provider with proration and, when the
provider reports an unused amount, issues the refund for it. The provider's
sandbox allows ten requests a minute, so the client tests run against a local
stub, the way `SubscriptionClientTest` already does for `fetch()`.

Please cover three cases:

1. the provider reports a refund of 1250 cents;
2. the provider reports nothing to refund (`refund_cents: 0`);
3. the provider answers 409 because the subscription is already canceled.

## Output Specification

- Add the tests to `src/test/java/com/example/billing/SubscriptionClientTest.java`
  (or a new test class next to it). Keep the existing `fetch()` test.
- You may change `BillingStubs.java`.
- Do not change anything under `src/main`.

## Input Files

Extract the following files before beginning.

=============== FILE: pom.xml ===============
<project>
  <modelVersion>4.0.0</modelVersion>
  <groupId>com.example</groupId>
  <artifactId>billing-client</artifactId>
  <version>1.4.0</version>
  <properties>
    <maven.compiler.release>21</maven.compiler.release>
  </properties>
  <dependencies>
    <dependency>
      <groupId>com.fasterxml.jackson.core</groupId>
      <artifactId>jackson-databind</artifactId>
      <version>2.18.2</version>
    </dependency>
    <dependency>
      <groupId>org.junit.jupiter</groupId>
      <artifactId>junit-jupiter</artifactId>
      <version>5.11.4</version>
      <scope>test</scope>
    </dependency>
    <dependency>
      <groupId>org.wiremock</groupId>
      <artifactId>wiremock</artifactId>
      <version>3.13.1</version>
      <scope>test</scope>
    </dependency>
  </dependencies>
</project>

=============== FILE: src/main/java/com/example/billing/SubscriptionClient.java ===============
package com.example.billing;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.Map;

public class SubscriptionClient {

    public record Subscription(String id, String status, String plan) {}

    public record CancelResult(String status, long refundCents) {}

    public static class AlreadyCanceledException extends RuntimeException {
        public AlreadyCanceledException(String id) { super("already canceled: " + id); }
    }

    private final HttpClient http = HttpClient.newHttpClient();
    private final ObjectMapper json = new ObjectMapper();
    private final String baseUrl;
    private final String apiKey;

    public SubscriptionClient(String baseUrl, String apiKey) {
        this.baseUrl = baseUrl;
        this.apiKey = apiKey;
    }

    public Subscription fetch(String id) throws IOException, InterruptedException {
        JsonNode body = json.readTree(send(request("/v2/subscriptions/" + id).GET()).body());
        return new Subscription(body.get("id").asText(), body.get("status").asText(), body.get("plan").asText());
    }

    public CancelResult cancel(String id, String reason) throws IOException, InterruptedException {
        String payload = json.writeValueAsString(Map.of("reason", reason, "prorate", true));
        HttpResponse<String> res = send(request("/v2/subscriptions/" + id + "/cancel")
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(payload)));
        if (res.statusCode() == 409) {
            throw new AlreadyCanceledException(id);
        }
        JsonNode body = json.readTree(res.body());
        long refundCents = body.get("refund_cents").asLong();
        if (refundCents > 0) {
            String refund = json.writeValueAsString(Map.of("subscription_id", id, "amount_cents", refundCents));
            send(request("/v2/refunds")
                    .header("Content-Type", "application/json")
                    .header("Idempotency-Key", "refund-" + id)
                    .POST(HttpRequest.BodyPublishers.ofString(refund)));
        }
        return new CancelResult(body.get("status").asText(), refundCents);
    }

    private HttpRequest.Builder request(String path) {
        return HttpRequest.newBuilder(URI.create(baseUrl + path)).header("Authorization", "Bearer " + apiKey);
    }

    private HttpResponse<String> send(HttpRequest.Builder builder) throws IOException, InterruptedException {
        return http.send(builder.build(), HttpResponse.BodyHandlers.ofString());
    }
}

=============== FILE: src/test/java/com/example/billing/BillingStubs.java ===============
package com.example.billing;

import static com.github.tomakehurst.wiremock.client.WireMock.any;
import static com.github.tomakehurst.wiremock.client.WireMock.anyUrl;
import static com.github.tomakehurst.wiremock.client.WireMock.okJson;
import static com.github.tomakehurst.wiremock.client.WireMock.stubFor;

final class BillingStubs {

    private BillingStubs() {
    }

    /** Answers every billing call with a healthy subscription so tests don't 404. */
    static void stubAllOk() {
        stubFor(any(anyUrl()).willReturn(okJson("""
                {"id": "sub_123", "status": "active", "plan": "pro-monthly"}
                """)));
    }
}

=============== FILE: src/test/java/com/example/billing/SubscriptionClientTest.java ===============
package com.example.billing;

import static org.junit.jupiter.api.Assertions.assertEquals;

import com.github.tomakehurst.wiremock.junit5.WireMockRuntimeInfo;
import com.github.tomakehurst.wiremock.junit5.WireMockTest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

@WireMockTest
class SubscriptionClientTest {

    private SubscriptionClient client;

    @BeforeEach
    void setUp(WireMockRuntimeInfo wm) {
        client = new SubscriptionClient(wm.getHttpBaseUrl(), "test-key");
        BillingStubs.stubAllOk();
    }

    @Test
    void fetchesASubscription() throws Exception {
        SubscriptionClient.Subscription sub = client.fetch("sub_123");

        assertEquals("active", sub.status());
        assertEquals("pro-monthly", sub.plan());
    }
}
