'use strict';

const { OpenFeature } = require('@openfeature/server-sdk');
const { HttpFlagProvider } = require('./http-provider');

// Called once at service start-up (and by the tests).
async function initFlags() {
  await OpenFeature.setProviderAndWait(new HttpFlagProvider({
    url: process.env.FLAG_SERVICE_URL,
    token: process.env.FLAG_SERVICE_TOKEN,
  }));
}

function flags() {
  return OpenFeature.getClient('pricing');
}

module.exports = { initFlags, flags };
