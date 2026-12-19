describe('invoices', () => {
  it('shows the invoice list', () => {
    cy.visit('/invoices');
    cy.get('[data-cy=invoice-row]').should('have.length.greaterThan', 0);
  });
});
