import { registerWithUpdateToast } from './update-toast.js';

registerWithUpdateToast({
  toast: document.querySelector('[data-testid="update-toast"]'),
  refreshButton: document.querySelector('[data-testid="update-toast"] button'),
});
