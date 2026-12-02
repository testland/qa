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
