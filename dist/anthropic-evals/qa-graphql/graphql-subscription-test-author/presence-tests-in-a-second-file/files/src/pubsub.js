import { EventEmitter, on } from 'node:events';

export function createPubSub() {
  const emitter = new EventEmitter();
  emitter.setMaxListeners(0);
  return {
    publish: (topic, payload) => emitter.emit(topic, payload),
    subscriberCount: (topic) => emitter.listenerCount(topic),
    subscribe(topic) {
      // Listens from the moment subscribe() is called; return() removes the listener.
      const events = on(emitter, topic);
      return {
        async next() {
          const { done, value } = await events.next();
          return done ? { done, value: undefined } : { done, value: value[0] };
        },
        return: () => events.return(),
        [Symbol.asyncIterator]() { return this; },
      };
    },
  };
}
