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
