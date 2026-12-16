import { CY_FACILITIES, CY_USERS, DAYS, getDateForWeekday, REAL_ACCOUNTS } from '../support/testConstants';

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

  const ensureFutureSlotVisible = () => {
    const now = new Date();
    if (now.getDay() === 0 && now.getHours() >= 20) {
      cy.goToNextWeek();
    }
  };

  it('[TC-85] Vizualizarea în timp real fără a fi autentificat (guest) al orarului tuturor facilităților', () => {
    assertAllFacilitiesVisible();
    ensureFutureSlotVisible();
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
    ensureFutureSlotVisible();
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
    ensureFutureSlotVisible();
    cy.contains('tbody td button', 'Rezervă').first().click();

    cy.get('[role="alert"]')
      .should('be.visible')
      .and('contain.text', 'Doar studenții pot crea rezervări sau intra în lista de așteptare.');
    cy.get('[role="dialog"]').should('not.exist');
    cy.contains('tbody td button', 'Rezervă').should('exist');
  });

  it('[BUG-1, KAN-19] Datele săptămânii sunt ordonate Luni–Duminică și navigarea între săptămâni funcționează', () => {
    cy.selectFacility(CY_FACILITIES.exclusive.name);

    const readHeaderDates = () =>
      cy.get('thead th span.block').then(($spans) =>
        Array.from($spans, (el) => el.textContent?.trim() ?? ''),
      );

    readHeaderDates().then((dates) => {
      expect(dates).to.have.length(7);
      expect(dates).to.deep.eq(DAYS.map((_, idx) => getDateForWeekday(idx, 0)));
      for (let i = 1; i < dates.length; i += 1) {
        expect(dates[i] > dates[i - 1], `${dates[i]} > ${dates[i - 1]}`).to.eq(true);
      }
    });

    cy.goToNextWeek();
    readHeaderDates().should('deep.eq', DAYS.map((_, idx) => getDateForWeekday(idx, 1)));

    cy.get('button[title="Revino la săptămâna curentă"]').click();
    cy.contains('Se încarcă orarul din baza de date…').should('not.exist');
    readHeaderDates().should('deep.eq', DAYS.map((_, idx) => getDateForWeekday(idx, 0)));
  });
});
