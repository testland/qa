export const deploy = (request, v) => request.post(`/__test/sw-version/${v}`);

export const swVersion = (page) =>
  page.evaluate(() => new Promise((resolve) => {
    const channel = new MessageChannel();
    channel.port1.onmessage = (e) => resolve(e.data);
    navigator.serviceWorker.controller.postMessage('version', [channel.port2]);
  }));
