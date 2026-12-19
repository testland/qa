// Stand-in for chrome.runtime so popup and service worker run in one process.
const listeners = [];

globalThis.chrome = {
  runtime: {
    onMessage: { addListener: (fn) => listeners.push(fn) },
    sendMessage(message) {
      return new Promise((resolve) => {
        let answered = false;
        const sendResponse = (response) => {
          answered = true;
          resolve(response);
        };
        for (const fn of listeners) fn(message, { id: 'tabtrail' }, sendResponse);
        if (!answered) resolve(undefined);
      });
    },
  },
};
