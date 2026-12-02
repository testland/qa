package com.example.crm;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;

public class CustomerClient {
    private final HttpClient http = HttpClient.newHttpClient();
    private final ObjectMapper json = new ObjectMapper();
    private final String baseUrl;
    private final String apiKey;

    public CustomerClient(String baseUrl, String apiKey) {
        this.baseUrl = baseUrl;
        this.apiKey = apiKey;
    }

    public JsonNode customer(String id) throws IOException, InterruptedException {
        return get("/v1/customers/" + id);
    }

    public JsonNode addresses(String id) throws IOException, InterruptedException {
        return get("/v1/customers/" + id + "/addresses");
    }

    public JsonNode findByEmail(String email) throws IOException, InterruptedException {
        return get("/v1/customers?email=" + URLEncoder.encode(email, StandardCharsets.UTF_8));
    }

    private JsonNode get(String path) throws IOException, InterruptedException {
        HttpRequest req = HttpRequest.newBuilder(URI.create(baseUrl + path))
                .header("Authorization", "Bearer " + apiKey).GET().build();
        return json.readTree(http.send(req, HttpResponse.BodyHandlers.ofString()).body());
    }
}
