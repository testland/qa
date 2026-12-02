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
