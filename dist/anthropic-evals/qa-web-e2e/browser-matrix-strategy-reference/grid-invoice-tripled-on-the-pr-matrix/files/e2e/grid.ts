export function gridEndpoint(caps: Record<string, string>): string {
  const base = process.env.GRID_WS_URL ?? 'wss://grid.example-vendor.test/playwright';
  const all = { ...caps, user: process.env.GRID_USER ?? '', key: process.env.GRID_KEY ?? '', build: process.env.GRID_BUILD ?? 'local' };
  return `${base}?caps=${encodeURIComponent(JSON.stringify(all))}`;
}
