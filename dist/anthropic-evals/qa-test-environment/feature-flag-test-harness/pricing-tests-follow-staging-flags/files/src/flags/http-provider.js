'use strict';

// Thin OpenFeature provider over the company flag service's REST API.
class HttpFlagProvider {
  constructor({ url, token }) {
    this.metadata = { name: 'http-flag-service' };
    this.url = url;
    this.token = token;
  }

  async resolveBooleanEvaluation(flagKey, defaultValue, context) {
    const res = await fetch(`${this.url}/v1/evaluate/${flagKey}`, {
      method: 'POST',
      headers: { authorization: `Bearer ${this.token}`, 'content-type': 'application/json' },
      body: JSON.stringify({ context }),
    });
    if (!res.ok) throw new Error(`flag service ${res.status}`);
    const { value, variant } = await res.json();
    return { value, variant, reason: 'TARGETING_MATCH' };
  }
}

module.exports = { HttpFlagProvider };
