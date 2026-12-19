import { Workbox } from 'workbox-window';

export function registerWithUpdateToast({ toast, refreshButton }) {
  if (!('serviceWorker' in navigator)) return null;
  const wb = new Workbox('/sw.js');

  wb.addEventListener('waiting', () => {
    toast.hidden = false;
    refreshButton.onclick = () => {
      wb.addEventListener('controlling', () => window.location.reload());
      wb.messageSkipWaiting();
    };
  });

  wb.register();
  return wb;
}
