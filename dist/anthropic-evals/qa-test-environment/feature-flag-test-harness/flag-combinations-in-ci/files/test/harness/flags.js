'use strict';

const { OpenFeature, InMemoryProvider } = require('@openfeature/server-sdk');

// Pins every flag to the value in FLAGS_JSON for the whole test process.
async function pinFlagsFromEnv() {
  const flags = JSON.parse(process.env.FLAGS_JSON || '{}');
  await OpenFeature.setProviderAndWait(new InMemoryProvider(
    Object.fromEntries(Object.entries(flags).map(([key, value]) => [key, {
      variants: { pinned: value }, defaultVariant: 'pinned', disabled: false,
    }])),
  ));
}

module.exports = { pinFlagsFromEnv };
