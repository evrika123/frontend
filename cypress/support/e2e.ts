import 'cypress-mochawesome-reporter/register';
import './commands';

before(() => {
  cy.task('seedCypressFixtures');
});

after(() => {
  cy.task('resetCypressFixtures');
});
