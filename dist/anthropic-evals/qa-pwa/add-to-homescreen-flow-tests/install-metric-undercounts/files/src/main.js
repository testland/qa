import { setupInstallUI } from './install-ui.js';
import { track } from './analytics.js';

setupInstallUI({
  win: window,
  button: document.querySelector('#install'),
  track,
});

if (window.matchMedia('(display-mode: standalone)').matches) {
  track('standalone_launch');
}
