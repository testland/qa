import { createStore } from './store.js';
import { createSession } from './session.js';
import { renderBoard } from './render.js';

const store = createStore();
const session = createSession();

// Handy when poking at the board from the devtools console.
window.app = { store, session };

session.onChange(() => renderBoard(document.getElementById('root'), store, session));
store.subscribe(() => renderBoard(document.getElementById('root'), store, session));
renderBoard(document.getElementById('root'), store, session);
