package com.example.crm;

import static com.github.tomakehurst.wiremock.client.WireMock.*;
import static org.junit.jupiter.api.Assertions.assertEquals;

import com.fasterxml.jackson.databind.JsonNode;
import com.github.tomakehurst.wiremock.junit5.WireMockRuntimeInfo;
import com.github.tomakehurst.wiremock.junit5.WireMockTest;
import org.junit.jupiter.api.Test;

@WireMockTest
class CustomerClientTest {

    @Test
    void readsACustomer(WireMockRuntimeInfo wm) throws Exception {
        stubFor(get(urlEqualTo("/v1/customers/c_1"))
                .willReturn(okJson("{\"id\":\"c_1\",\"name\":\"Test Customer\",\"email\":\"test@example.test\"}")));

        JsonNode customer = new CustomerClient(wm.getHttpBaseUrl(), "k").customer("c_1");

        assertEquals("Test Customer", customer.get("name").asText());
    }

    @Test
    void listsAddresses(WireMockRuntimeInfo wm) throws Exception {
        stubFor(get(urlEqualTo("/v1/customers/c_1/addresses"))
                .willReturn(okJson("[{\"line1\":\"1 Test Street\",\"country\":\"GB\"}]")));

        JsonNode addresses = new CustomerClient(wm.getHttpBaseUrl(), "k").addresses("c_1");

        assertEquals(1, addresses.size());
    }
}
