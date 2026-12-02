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
