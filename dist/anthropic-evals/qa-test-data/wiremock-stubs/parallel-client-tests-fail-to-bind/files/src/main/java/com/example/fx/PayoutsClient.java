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
