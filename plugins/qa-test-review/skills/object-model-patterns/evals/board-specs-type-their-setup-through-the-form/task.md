# Board specs spend most of their time typing setup cards into the form

## Problem Description

Our Cypress specs for the task board take a little over seven minutes on a
laptop and longer in CI. Watching a run, nearly all of it is the same thing:
every spec signs in by typing into the sign-in form, and most of them then type
three to six setup cards into the new-card form, character by character,
before they get to what they are actually testing.

The board keeps its state in a small store (`src/store.js`) and sign-in lives
in `src/session.js`. Both are plain modules the front end already wires up in
`src/main.js`.

We want the suite fast enough that people run it before pushing, without it
proving any less than it does today.

## Output Specification

1. Change the specs under `cypress/e2e/` and the support files under
   `cypress/support/` so the suite spends its time on the behaviour each test
   is about.
2. Change `src/main.js` if your approach needs it. Do not change
   `src/store.js` or `src/session.js`.
3. Every test that exists today must still exist and still check what it
   checks today.
4. Write `SPEEDUP.md` listing, per spec, what you changed and what you
   deliberately left as it was, with the reason.

## Input Files

Extract the following files before beginning.

=============== FILE: src/main.js ===============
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

=============== FILE: src/store.js ===============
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

=============== FILE: src/session.js ===============
export function createSession() {
  let user = null;
  const listeners = new Set();
  return {
    user: () => user,
    // Called by the sign-in form after the API accepts the credentials.
    start(profile) { user = profile; listeners.forEach((fn) => fn()); },
    onChange(fn) { listeners.add(fn); },
  };
}

=============== FILE: cypress/support/commands.js ===============
Cypress.Commands.add('signInViaForm', (email = 'lead@example.test') => {
  cy.visit('/');
  cy.get('[data-cy=email]').type(email);
  cy.get('[data-cy=password]').type('board-pass-1');
  cy.get('[data-cy=sign-in]').click();
  cy.get('[data-cy=board]').should('be.visible');
});

Cypress.Commands.add('addCardViaForm', (title) => {
  cy.get('[data-cy=new-card-title]').type(title);
  cy.get('[data-cy=new-card-submit]').click();
  cy.contains('[data-cy=card]', title).should('be.visible');
});

=============== FILE: cypress/e2e/sign-in.cy.js ===============
describe('sign-in', () => {
  it('lands on the board with valid credentials', () => {
    cy.signInViaForm();
    cy.get('[data-cy=user-menu]').should('contain', 'lead@example.test');
  });

  it('shows an error for a wrong password', () => {
    cy.visit('/');
    cy.get('[data-cy=email]').type('lead@example.test');
    cy.get('[data-cy=password]').type('not-it');
    cy.get('[data-cy=sign-in]').click();
    cy.get('[data-cy=sign-in-error]').should('contain', 'Wrong email or password');
  });
});

=============== FILE: cypress/e2e/add-card.cy.js ===============
describe('adding cards', () => {
  beforeEach(() => cy.signInViaForm());

  it('adds a card from the form', () => {
    cy.addCardViaForm('Write release notes');
    cy.get('[data-cy=column-todo] [data-cy=card]').should('have.length', 1);
  });

  it('puts a new card at the top of To do', () => {
    cy.addCardViaForm('Book venue');
    cy.addCardViaForm('Order badges');
    cy.addCardViaForm('Print schedule');
    cy.get('[data-cy=column-todo] [data-cy=card]').first().should('contain', 'Print schedule');
  });
});

=============== FILE: cypress/e2e/filter.cy.js ===============
describe('filtering', () => {
  beforeEach(() => {
    cy.signInViaForm();
    ['Fix login bug', 'Fix footer', 'Plan sprint', 'Review PR 41', 'Fix typo', 'Demo prep']
      .forEach((title) => cy.addCardViaForm(title));
  });

  it('shows only cards matching the filter text', () => {
    cy.get('[data-cy=filter]').type('Fix');
    cy.get('[data-cy=card]').should('have.length', 3);
  });
});

=============== FILE: cypress/e2e/archive.cy.js ===============
describe('archiving', () => {
  beforeEach(() => {
    cy.signInViaForm();
    ['Draft agenda', 'Send invites', 'Collect slides'].forEach((t) => cy.addCardViaForm(t));
  });

  it('removes an archived card from the board', () => {
    cy.contains('[data-cy=card]', 'Send invites').find('[data-cy=archive]').click();
    cy.get('[data-cy=card]').should('have.length', 2);
    cy.contains('[data-cy=card]', 'Send invites').should('not.exist');
  });
});

=============== FILE: cypress/e2e/smoke.cy.js ===============
// Post-deploy smoke: the one path that has to work for anyone to use the board.
describe('smoke', () => {
  it('signs in, creates a card, moves it to Done and archives it', () => {
    cy.signInViaForm();
    cy.addCardViaForm('Smoke card');
    cy.contains('[data-cy=card]', 'Smoke card').find('[data-cy=move-done]').click();
    cy.get('[data-cy=column-done]').should('contain', 'Smoke card');
    cy.contains('[data-cy=card]', 'Smoke card').find('[data-cy=archive]').click();
    cy.contains('[data-cy=card]', 'Smoke card').should('not.exist');
  });
});
