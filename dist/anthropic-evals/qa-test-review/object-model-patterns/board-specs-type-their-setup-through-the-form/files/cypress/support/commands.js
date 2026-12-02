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
