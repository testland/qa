let seq = 0;

export function postMessage(pubsub, roomId, authorId, text) {
  pubsub.publish(`room:${roomId}`, { id: `m${++seq}`, roomId, kind: 'USER', text, authorId });
}

export function announceJoin(pubsub, roomId, userName) {
  pubsub.publish(`room:${roomId}`, {
    id: `m${++seq}`, roomId, kind: 'SYSTEM', text: `${userName} joined the room`, authorId: 'system',
  });
}
