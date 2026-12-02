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
