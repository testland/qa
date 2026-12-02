export function createStore() {
  let cards = [];
  let filter = '';
  const listeners = new Set();
  const emit = () => listeners.forEach((fn) => fn());
  return {
    cards: () => cards.filter((c) => !c.archived && c.title.includes(filter)),
    addCard(title, column = 'todo') {
      cards = [{ id: `c${cards.length + 1}`, title, column, archived: false }, ...cards];
      emit();
    },
    moveCard(id, column) { cards = cards.map((c) => (c.id === id ? { ...c, column } : c)); emit(); },
    archiveCard(id) { cards = cards.map((c) => (c.id === id ? { ...c, archived: true } : c)); emit(); },
    setFilter(text) { filter = text; emit(); },
    subscribe(fn) { listeners.add(fn); },
  };
}
