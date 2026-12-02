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
