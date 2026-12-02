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
