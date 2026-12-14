import './commands';

before(() => {
  cy.task('seedCypressFixtures');
});

after(() => {
  cy.task('resetCypressFixtures');
});
