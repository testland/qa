const banner = document.querySelector('[data-testid="update-banner"]');
const hadController = Boolean(navigator.serviceWorker.controller);

function offer(worker) {
  banner.hidden = false;
  banner.querySelector('button').onclick = () => worker.postMessage({ type: 'SKIP_WAITING' });
}

navigator.serviceWorker.register('/sw.js').then((reg) => {
  if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
  reg.addEventListener('updatefound', () => {
    const worker = reg.installing;
    worker.addEventListener('statechange', () => {
      if (worker.state === 'installed' && navigator.serviceWorker.controller) offer(worker);
    });
  });
});

navigator.serviceWorker.addEventListener('controllerchange', () => {
  if (hadController) location.reload();
});
