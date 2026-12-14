import { getTomorrowInfo } from '../support/testConstants';

interface CustomScenarioConfig {
  studentEmail: string;
  facilityName: string;
  hour: string;
  pauseForManualControl: boolean;
}

describe('Playground & Test Personalizabil (Mod Interactiv / Custom Data)', () => {
  before(() => {
    cy.task('resetCypressFixtures');
  });

  it('Rulează scenariul definit în cypress/fixtures/custom-scenario.json (cu opțiune de pauză pentru control manual)', () => {
    cy.fixture<CustomScenarioConfig>('custom-scenario.json').then((scenario) => {
      const tomorrow = getTomorrowInfo();

      cy.visit('/');
      cy.loginAs(scenario.studentEmail);
      cy.selectFacility(scenario.facilityName);

      // Dacă rulezi în Chrome (npm run cy:chrome) și setezi "pauseForManualControl": true în custom-scenario.json,
      // Cypress pune pauză aici și îți lasă control complet în aplicație până apeși Resume.
      if (Cypress.config('isInteractive') && scenario.pauseForManualControl) {
        cy.pause();
      }

      cy.bookSlotCell(tomorrow.dayIndex, scenario.hour).then((pinCode) => {
        cy.switchTab('Rezervările Mele');
        cy.contains(scenario.facilityName).should('be.visible');
        cy.contains(`PIN: ${pinCode}`).should('be.visible');
      });
    });
  });
});
