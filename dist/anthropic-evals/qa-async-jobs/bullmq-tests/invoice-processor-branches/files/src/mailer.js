export async function sendInvoice(to, pdfUrl) {
  const res = await fetch(`${process.env.MAIL_API_URL}/send`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ to, template: 'invoice', vars: { pdfUrl } }),
  });
  if (!res.ok) throw new Error(`mail api returned ${res.status}`);
}
