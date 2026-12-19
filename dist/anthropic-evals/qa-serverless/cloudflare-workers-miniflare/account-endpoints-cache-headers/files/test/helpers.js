export function fakeKV(entries = {}) {
  const store = new Map(Object.entries(entries));
  return {
    async get(key, type) {
      if (!store.has(key)) return null;
      const raw = store.get(key);
      return type === 'json' ? JSON.parse(raw) : raw;
    },
    async put(key, value) {
      store.set(key, value);
    },
  };
}

export function request(path, init = {}) {
  return new Request(`https://api.shop.example${path}`, init);
}
