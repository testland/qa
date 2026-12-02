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
