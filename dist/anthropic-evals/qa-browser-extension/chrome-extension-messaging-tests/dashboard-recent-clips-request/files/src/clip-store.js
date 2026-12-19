let nextId = 1;
const clips = [];

export const clipStore = {
  save(text, sourceUrl) {
    const clip = { id: nextId++, text, sourceUrl };
    clips.push(clip);
    return { ...clip };
  },
  all() {
    return clips.map((c) => ({ ...c }));
  },
  reset() {
    clips.length = 0;
    nextId = 1;
  },
};
