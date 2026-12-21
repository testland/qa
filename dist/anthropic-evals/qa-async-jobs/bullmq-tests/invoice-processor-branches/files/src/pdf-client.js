export class PdfServiceError extends Error {}

export async function render(invoice) {
  const res = await fetch(`${process.env.PDF_SERVICE_URL}/render`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(invoice),
  });
  if (!res.ok) throw new PdfServiceError(`pdf service returned ${res.status}`);
  return (await res.json()).url;
}
