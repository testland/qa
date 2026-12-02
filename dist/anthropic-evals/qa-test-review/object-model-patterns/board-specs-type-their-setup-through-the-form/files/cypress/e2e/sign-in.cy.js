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
