import { API_BASE } from './testConstants';

let requestSeq = 0;

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Cypress {
    interface Chainable {
      loginAs(email: string): Chainable<void>;
      logout(): Chainable<void>;
      selectFacility(name: string): Chainable<void>;
      switchTab(label: string): Chainable<void>;
      getAuthToken(email: string): Chainable<string>;
      bookSlotCell(dayIndex: number, hour: string): Chainable<string>;
      clickSlotCell(dayIndex: number, hour: string): Chainable<void>;
      goToTomorrowWeekIfNeeded(): Chainable<void>;
    }
  }
}

Cypress.Commands.add('loginAs', (email: string) => {
  requestSeq += 1;
  const alias = `loginReq_${requestSeq}`;
  cy.intercept('POST', `${API_BASE}/auth/login`).as(alias);
  cy.get('input[type="email"]').clear().type(email);
  cy.contains('button[type="submit"]', 'Conectare').click();
  cy.wait(`@${alias}`).its('response.statusCode').should('eq', 200);
  cy.contains('button', 'Ieșire').should('be.visible');
});

Cypress.Commands.add('logout', () => {
  cy.contains('button', 'Ieșire').click();
  cy.get('input[type="email"]').should('be.visible');
});

Cypress.Commands.add('selectFacility', (name: string) => {
  requestSeq += 1;
  const alias = `weeklySlots_${requestSeq}`;
  cy.intercept('GET', `${API_BASE}/facilities/*/weekly-slots*`).as(alias);
  cy.get('#facilitySelect')
    .find('option')
    .contains(name)
    .then(($opt) => {
      const val = String($opt.val());
      cy.get('#facilitySelect').select(val);
    });
  cy.contains('Se încarcă orarul din baza de date…').should('not.exist');
  cy.get('tbody tr').should('have.length.greaterThan', 0);
});

Cypress.Commands.add('switchTab', (label: string) => {
  cy.get('header nav').contains('button', label).click();
});

Cypress.Commands.add('getAuthToken', (email: string) => {
  return cy
    .request<{ token: string }>('POST', `${API_BASE}/auth/login`, { email })
    .then((res) => res.body.token);
});

Cypress.Commands.add('clickSlotCell', (dayIndex: number, hour: string) => {
  cy.contains('tbody tr', hour)
    .find('td')
    .eq(dayIndex + 1)
    .find('button')
    .click();
});

Cypress.Commands.add('bookSlotCell', (dayIndex: number, hour: string) => {
  requestSeq += 1;
  const alias = `createBookingReq_${requestSeq}`;
  const slotsAlias = `postBookingSlots_${requestSeq}`;
  cy.intercept('POST', `${API_BASE}/bookings`).as(alias);
  cy.intercept('GET', `${API_BASE}/facilities/*/weekly-slots*`).as(slotsAlias);
  cy.clickSlotCell(dayIndex, hour);
  cy.get('[role="dialog"]').within(() => {
    cy.contains('button', 'Confirmă').click();
  });
  return cy.wait(`@${alias}`).then((interception) => {
    expect(interception.response?.statusCode).to.eq(201);
    const pinCode = String(interception.response?.body?.pinCode);
    expect(pinCode).to.match(/^\d{4}$/);
    cy.wait(`@${slotsAlias}`).its('response.statusCode').should('be.oneOf', [200, 304]);
    cy.get('[role="dialog"]').should('contain.text', pinCode);
    cy.get('[role="dialog"]').contains('button', 'Închide').click();
    cy.get('[role="dialog"]').should('not.exist');
    return cy.wrap(pinCode);
  });
});

Cypress.Commands.add('goToTomorrowWeekIfNeeded', () => {
  if (new Date().getDay() !== 0) return cy.wrap(undefined);

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const nextWeekDates = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(tomorrow);
    date.setDate(tomorrow.getDate() + index);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  });

  cy.intercept('GET', `${API_BASE}/facilities/*/weekly-slots*`, (request) => {
    const requestedDates = String(request.query.dates ?? '').split(',');
    if (requestedDates[0] !== nextWeekDates[0]) {
      request.query.dates = nextWeekDates.join(',');
    }
  }).as('tomorrowWeekSlots');

  return cy.get('#facilitySelect').then(($select) => {
    const currentFacility = String($select.val());
    const otherFacility = Array.from(($select[0] as HTMLSelectElement).options)
      .find((option) => option.value !== currentFacility)?.value;
    if (!otherFacility) throw new Error('Nu există o altă facilitate pentru reîncărcarea săptămânii.');

    cy.get('#facilitySelect').select(otherFacility);
    cy.wait('@tomorrowWeekSlots').its('response.statusCode').should('be.oneOf', [200, 304]);
    cy.get('#facilitySelect').select(currentFacility);
    cy.wait('@tomorrowWeekSlots').its('response.statusCode').should('be.oneOf', [200, 304]);
  });
});

export {};
