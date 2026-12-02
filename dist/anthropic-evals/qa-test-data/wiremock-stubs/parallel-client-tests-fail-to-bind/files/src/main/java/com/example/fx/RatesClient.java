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
