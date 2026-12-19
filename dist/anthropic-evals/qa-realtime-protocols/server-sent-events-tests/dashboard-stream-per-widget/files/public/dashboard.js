// One live feed per widget. `render(topic, payload)` updates that widget.
export function mountWidgets(topics, render, { EventSourceImpl = globalThis.EventSource } = {}) {
  return topics.map((topic) => {
    const es = new EventSourceImpl(`/api/stream/${topic}`);
    es.onmessage = (e) => render(topic, JSON.parse(e.data));
    return es;
  });
}
