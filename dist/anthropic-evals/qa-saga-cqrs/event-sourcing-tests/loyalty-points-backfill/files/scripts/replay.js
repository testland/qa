'use strict';

// Rebuild read models by re-publishing the event log through the bus.
// Usage: EVENT_LOG=/path/to/events.jsonl node scripts/replay.js
const fs = require('node:fs');
const { createApp } = require('../src/app');
const { smtpMailer } = require('../src/mailer');

const app = createApp({ mailer: smtpMailer() });
const lines = fs.readFileSync(process.env.EVENT_LOG, 'utf8').split('\n').filter(Boolean);
for (const line of lines) app.bus.publish(JSON.parse(line));
console.log(`replayed ${lines.length} events`);
