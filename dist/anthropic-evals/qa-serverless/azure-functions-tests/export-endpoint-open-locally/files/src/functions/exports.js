const { app } = require('@azure/functions');
const { buildExport } = require('../lib/export');

app.http('exports', {
  methods: ['GET'],
  authLevel: 'function',
  route: 'exports/{tenant}',
  handler: async (request, context) => {
    const tenant = request.params.tenant;
    context.log(`export requested for ${tenant}`);
    return { status: 200, jsonBody: await buildExport(tenant) };
  },
});
