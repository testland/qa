// Live version, served with Cache-Control: max-age=31536000, immutable.
export function watchExport(exportId, ui) {
  const es = new EventSource(`/exports/${exportId}/events`);
  es.addEventListener('progress', (e) => ui.setProgress(JSON.parse(e.data).progress));
  es.addEventListener('done', (e) => ui.showDownload(JSON.parse(e.data).file));
}
