import { API_BASE, CY_FACILITIES, CY_USERS, getTomorrowInfo } from '../support/testConstants';

const getBookingTomorrowInfo = () => {
  const tomorrow = getTomorrowInfo();
  if (new Date().getDay() === 0) {
    const [year, month, day] = tomorrow.dateStr.split('-').map(Number);
    const nextWeekMonday = new Date(year, month - 1, day + 7);
    tomorrow.dateStr = `${nextWeekMonday.getFullYear()}-${String(nextWeekMonday.getMonth() + 1).padStart(2, '0')}-${String(nextWeekMonday.getDate()).padStart(2, '0')}`;
  }
  return tomorrow;
};

describe('KAN-38 – Creare, verificare PIN și anulare rezervare', () => {
  beforeEach(() => {
    cy.task('resetCypressFixtures');
    cy.visit('/');
  });

  it('Studentul creează o rezervare, verifică PIN-ul și o anulează din interfață', () => {
    const tomorrow = getBookingTomorrowInfo();

    cy.loginAs(CY_USERS.student1.email);
    cy.selectFacility(CY_FACILITIES.exclusive.name);
    cy.goToTomorrowWeekIfNeeded();

    cy.bookSlotCell(tomorrow.dayIndex, '10:00').then((pinCode) => {
      cy.switchTab('Rezervările Mele');
      cy.contains('Cotă rezervări active').parent().should('contain.text', '1 / 2');
      cy.contains('Rezervările mele & coduri PIN')
        .closest('section')
        .within(() => {
          cy.contains(CY_FACILITIES.exclusive.name).should('be.visible');
          cy.contains(tomorrow.dateStr).should('be.visible');
          cy.contains(`PIN: ${pinCode}`).should('be.visible');
          cy.contains('Confirmată').should('be.visible');
        });

      cy.intercept('PATCH', `${API_BASE}/bookings/*/cancel`).as('cancelBooking');
      cy.on('window:confirm', () => true);
      cy.contains('button', 'Anulează').click();
      cy.wait('@cancelBooking').its('response.statusCode').should('eq', 200);
      cy.contains('Anulată').should('be.visible');
      cy.contains('Cotă rezervări active').parent().should('contain.text', '0 / 2');
    });
  });

  it('Slotul de la 10:00 redevine disponibil după anularea rezervării', () => {
    const tomorrow = getBookingTomorrowInfo();

    cy.loginAs(CY_USERS.student1.email);
    cy.selectFacility(CY_FACILITIES.exclusive.name);
    cy.goToTomorrowWeekIfNeeded();
    cy.bookSlotCell(tomorrow.dayIndex, '10:00');

    cy.switchTab('Rezervările Mele');
    cy.intercept('PATCH', `${API_BASE}/bookings/*/cancel`).as('cancelBooking');
    cy.on('window:confirm', () => true);
    cy.contains('button', 'Anulează').click();
    cy.wait('@cancelBooking').its('response.statusCode').should('eq', 200);
    cy.contains('Anulată').should('be.visible');

    cy.switchTab('Calendar Orar');
    cy.selectFacility(CY_FACILITIES.exclusive.name);
    cy.goToTomorrowWeekIfNeeded();
    cy.contains('tbody tr', '10:00')
      .find('td')
      .eq(tomorrow.dayIndex + 1)
      .within(() => {
        cy.contains('button', 'Rezervă').should('be.visible');
      });
  });
});
