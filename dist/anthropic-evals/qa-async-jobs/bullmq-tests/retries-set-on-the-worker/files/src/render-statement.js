export class RendererUnavailable extends Error {}

export async function renderStatement(job) {
  const { accountId, month } = job.data;
  const res = await fetch(`${process.env.RENDERER_URL}/statements/${accountId}/${month}`, { method: 'POST' });
  if (res.status === 502 || res.status === 503) {
    throw new RendererUnavailable(`renderer unavailable (${res.status})`);
  }
  if (!res.ok) throw new Error(`renderer returned ${res.status}`);
  return (await res.json()).url;
}
