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
