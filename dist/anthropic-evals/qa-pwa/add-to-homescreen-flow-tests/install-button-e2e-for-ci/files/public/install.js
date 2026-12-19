const button = document.querySelector('#install');
let deferredPrompt = null;

const standalone = window.matchMedia('(display-mode: standalone)').matches;

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  if (standalone) return;
  deferredPrompt = event;
  button.hidden = false;
});

button.addEventListener('click', async () => {
  if (!deferredPrompt) return;
  const promptEvent = deferredPrompt;
  deferredPrompt = null;
  await promptEvent.prompt();
  const { outcome } = await promptEvent.userChoice;
  button.hidden = true;
  console.info('install outcome', outcome);
});

window.addEventListener('appinstalled', () => {
  deferredPrompt = null;
  button.hidden = true;
});
