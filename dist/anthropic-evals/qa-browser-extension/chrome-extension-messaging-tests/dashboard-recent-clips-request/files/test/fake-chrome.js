// Minimal stand-in for the parts of chrome.runtime the background uses.
const listeners = { message: [], messageExternal: [], connectExternal: [] };

const event = (list) => ({
  addListener: (fn) => list.push(fn),
  removeListener: (fn) => list.splice(list.indexOf(fn), 1),
});

globalThis.chrome = {
  runtime: {
    id: 'clipkeepmainextensionidaaaaaaaaa',
    onMessage: event(listeners.message),
    onMessageExternal: event(listeners.messageExternal),
    onConnectExternal: event(listeners.connectExternal),
  },
};

// Delivers a one-shot message and resolves with the first response, or
// undefined when no listener answers.
export function dispatch(kind, message, sender) {
  return new Promise((resolve) => {
    let keepOpen = false;
    for (const fn of listeners[kind]) {
      if (fn(message, sender, resolve) === true) keepOpen = true;
    }
    if (!keepOpen) setImmediate(() => resolve(undefined));
  });
}
