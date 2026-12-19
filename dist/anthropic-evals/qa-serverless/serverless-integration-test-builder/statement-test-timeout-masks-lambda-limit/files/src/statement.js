'use strict';

const defaultDeps = {
  renderPage: require('./pdf-client').renderPage,
  store: require('./store').store,
};

async function buildStatement(account, deps = defaultDeps) {
  const pages = [];
  for (const section of account.sections) {
    pages.push(await deps.renderPage(account.id, section));
  }
  return deps.store(account.id, pages);
}

async function handler(event, context, deps = defaultDeps) {
  for (const record of event.Records) {
    await buildStatement(JSON.parse(record.body), deps);
  }
}

module.exports = { buildStatement, handler };
