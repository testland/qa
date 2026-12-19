export function mountShareDialog(root, { docTitle, onInvite }) {
  const page = root.querySelector('#page');
  const trigger = root.querySelector('#share-trigger');
  const dialog = root.querySelector('#share-dialog');
  const email = dialog.querySelector('#share-email');
  const canEdit = dialog.querySelector('#share-can-edit');
  const send = dialog.querySelector('#share-send');
  const close = dialog.querySelector('#share-close');

  dialog.querySelector('#share-title').textContent = `Share "${docTitle}"`;

  function open() {
    dialog.hidden = false;
    page.setAttribute('inert', '');
    email.focus();
  }

  function shut() {
    dialog.hidden = true;
    page.removeAttribute('inert');
  }

  dialog.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const items = [email, canEdit, send, close];
    const i = items.indexOf(document.activeElement);
    if (e.shiftKey && i === 0) {
      e.preventDefault();
      items[items.length - 1].focus();
    } else if (!e.shiftKey && i === items.length - 1) {
      e.preventDefault();
      items[0].focus();
    }
  });

  canEdit.addEventListener('click', () => {
    const on = canEdit.getAttribute('aria-checked') === 'true';
    canEdit.setAttribute('aria-checked', String(!on));
  });
  canEdit.addEventListener('keydown', (e) => {
    if (e.key === ' ') {
      e.preventDefault();
      canEdit.click();
    }
  });

  send.addEventListener('click', async () => {
    await onInvite(email.value, canEdit.getAttribute('aria-checked') === 'true');
    const status = document.createElement('div');
    status.setAttribute('role', 'status');
    status.textContent = `Invite sent to ${email.value}`;
    dialog.querySelector('.share-footer').append(status);
  });

  trigger.addEventListener('click', open);
  close.addEventListener('click', shut);
}
