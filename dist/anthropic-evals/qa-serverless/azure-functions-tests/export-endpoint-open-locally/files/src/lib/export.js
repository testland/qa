async function buildExport(tenant) {
  return { tenant, generatedAt: new Date(0).toISOString(), rows: [] };
}

module.exports = { buildExport };
