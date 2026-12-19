// Custom Install button for the PWA.
export function setupInstallUI({ win, button, track }) {
  let deferredPrompt = null;
  button.hidden = true;

  win.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault(); // keep the mini-infobar away, we have our own button
    deferredPrompt = event;
    button.hidden = false;
  });

  button.addEventListener('click', async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    track('install_prompt', { outcome });
    if (outcome === 'accepted') {
      track('pwa_installed', { via: 'button' });
      button.hidden = true;
    }
  });
}
