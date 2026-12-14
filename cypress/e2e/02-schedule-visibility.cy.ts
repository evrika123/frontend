import { CY_FACILITIES, CY_USERS, DAYS, REAL_ACCOUNTS } from '../support/testConstants';

describe('Vizualizare Orar & Restrângere Rezervare pe Roluri (Testiny TC-67, TC-68, TC-82 – TC-85)', () => {
  before(() => {
    cy.task('resetCypressFixtures');
  });

  beforeEach(() => {
    cy.visit('/');
  });

  const assertAllFacilitiesVisible = () => {
    for (const day of DAYS) {
      cy.get('thead th').should('contain.text', day);
    }
    cy.selectFacility('Teren Sintetic Fotbal 2');
    cy.selectFacility('Teren Tenis Nr. 2');
    cy.selectFacility('Bazin Didactic Inot');
    cy.selectFacility('Sala Cardio & Functional');
    cy.selectFacility(CY_FACILITIES.exclusive.name);
  };

  it('[TC-85] Vizualizarea în timp real fără a fi autentificat (guest) al orarului tuturor facilităților', () => {
    assertAllFacilitiesVisible();
    cy.contains('tbody td button', 'Rezervă').first().click();
    cy.get('[role="alert"]').should('contain.text', 'Autentifică-te mai întâi cu contul USV.');
    cy.get('[role="dialog"]').should('not.exist');
  });

  it('[TC-82] Vizualizarea în timp real ca student al orarului tuturor facilităților', () => {
    cy.loginAs(CY_USERS.student1.email);
    assertAllFacilitiesVisible();
  });

  it('[TC-83] Vizualizarea în timp real ca profesor al orarului tuturor facilităților', () => {
    cy.loginAs(REAL_ACCOUNTS.professor.email);
    assertAllFacilitiesVisible();
  });

  it('[TC-84] Vizualizarea în timp real ca admin al orarului tuturor facilităților', () => {
    cy.loginAs(REAL_ACCOUNTS.admin.email);
    assertAllFacilitiesVisible();
  });

  it('[TC-67] Deny rezervare facilitate pe un interval de timp – profesor', () => {
    cy.loginAs(CY_USERS.prof1.email);
    cy.selectFacility('Teren Sintetic Fotbal 2');
    cy.contains('tbody td button', 'Rezervă').first().click();

    cy.get('[role="alert"]')
      .should('be.visible')
      .and('contain.text', 'Doar studenții pot crea rezervări sau intra în lista de așteptare.');
    cy.get('[role="dialog"]').should('not.exist');
    cy.contains('tbody td button', 'Rezervă').should('exist');
  });

  it('[TC-68] Deny rezervare facilitate pe un interval de timp – admin', () => {
    cy.loginAs(CY_USERS.admin.email);
    cy.selectFacility('Teren Sintetic Fotbal 2');
    cy.contains('tbody td button', 'Rezervă').first().click();

    cy.get('[role="alert"]')
      .should('be.visible')
      .and('contain.text', 'Doar studenții pot crea rezervări sau intra în lista de așteptare.');
    cy.get('[role="dialog"]').should('not.exist');
    cy.contains('tbody td button', 'Rezervă').should('exist');
  });
});
