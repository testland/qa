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
