import { API_BASE, CY_USERS } from '../support/testConstants';

describe('Administrare Facilități Sportive – CRUD (Admin)', () => {
  beforeEach(() => {
    cy.task('resetCypressFixtures');
    cy.visit('/');
  });

  it('Creează, editează, verifică în calendar și șterge o facilitate sportivă', () => {
    const createdName = 'Teren Baschet Cypress Nou';
    const updatedName = 'Teren Baschet Cypress Editat';

    cy.loginAs(CY_USERS.admin.email);
    cy.switchTab('Facilități');

    // 1. Create
    cy.get('input[placeholder*="Teren Sintetic"]').clear().type(createdName);
    cy.contains('label', 'Tip facilitate').parent().find('select').select('FOOTBALL');
    cy.get('#isExclusive').uncheck();
    cy.contains('label', 'Capacitate Max / Slot').parent().find('input').type('{selectall}10');

    cy.intercept('POST', `${API_BASE}/facilities`).as('createFacilityReq');
    cy.contains('button[type="submit"]', 'Salvează Facilitatea').click();
    cy.wait('@createFacilityReq').its('response.statusCode').should('eq', 201);

    cy.contains('td', createdName).should('be.visible');
    cy.contains('tr', createdName).should('contain.text', '10 pers.').and('contain.text', 'Concurent');

    // Verificare că sloturile s-au generat automat și apar în Calendar Orar
    cy.switchTab('Calendar Orar');
    cy.selectFacility(createdName);
    if (new Date().getDay() === 0 && new Date().getHours() >= 20) {
      cy.goToNextWeek();
    }
    cy.contains('tbody td button', '10/10 libere').should('exist');

    // 2. Update
    cy.switchTab('Facilități');
    cy.contains('tr', createdName).contains('button', 'Editează').click();
    cy.get('input[placeholder*="Teren Sintetic"]').clear().type(updatedName);
    cy.contains('label', 'Capacitate Max / Slot').parent().find('input').type('{selectall}12');

    cy.intercept('PUT', `${API_BASE}/facilities/*`).as('updateFacilityReq');
    cy.contains('button[type="submit"]', 'Actualizează Facilitatea').click();
    cy.wait('@updateFacilityReq').its('response.statusCode').should('eq', 200);

    cy.contains('td', updatedName).should('be.visible');
    cy.contains('tr', updatedName).should('contain.text', '12 pers.');

    // 3. Delete
    cy.on('window:confirm', () => true);
    cy.intercept('DELETE', `${API_BASE}/facilities/*`).as('deleteFacilityReq');
    cy.contains('tr', updatedName).contains('button', 'Șterge').click();
    cy.wait('@deleteFacilityReq').its('response.statusCode').should('eq', 204);
    cy.contains('td', updatedName).should('not.exist');
  });

  it('[DATA-FAC-01] Validări date invalide la crearea și actualizarea facilităților (UI & API)', () => {
    cy.loginAs(CY_USERS.admin.email);
    cy.switchTab('Facilități');

    // UI blochează numele gol prin atributul required
    cy.contains('button[type="submit"]', 'Salvează Facilitatea').click();
    cy.get('input[placeholder*="Teren Sintetic"]:invalid').should('exist');

    cy.getAuthToken(CY_USERS.admin.email).then((adminToken) => {
      const invalidPayloads = [
        { name: '   ', type: 'TENNIS', maxCapacity: 2, isExclusive: true, expectedError: 'obligatorii' },
        { name: 'Teren Invalid Tip', type: 'BASKETBALL', maxCapacity: 5, isExclusive: false, expectedError: 'Tip invalid' },
        { name: 'Teren Capacitate 0', type: 'TENNIS', maxCapacity: 0, isExclusive: false, expectedError: 'număr întreg pozitiv' },
        { name: 'Teren Capacitate Zecimală', type: 'POOL', maxCapacity: 2.5, isExclusive: false, expectedError: 'număr întreg pozitiv' },
        { name: 'Teren Boolean Invalid', type: 'FITNESS', maxCapacity: 10, isExclusive: 'da', expectedError: 'boolean' },
      ];

      for (const payload of invalidPayloads) {
        cy.request({
          method: 'POST',
          url: `${API_BASE}/facilities`,
          headers: { Authorization: `Bearer ${adminToken}` },
          body: payload,
          failOnStatusCode: false,
        }).then((res) => {
          expect(res.status).to.eq(400);
          expect(res.body.error).to.contain(payload.expectedError);
        });
      }

      // UUID invalid și UUID inexistent
      cy.request({
        method: 'GET',
        url: `${API_BASE}/facilities/invalid-uuid-123`,
        failOnStatusCode: false,
      }).its('status').should('eq', 400);

      cy.request({
        method: 'GET',
        url: `${API_BASE}/facilities/00000000-0000-0000-0000-000000000000`,
        failOnStatusCode: false,
      }).its('status').should('eq', 404);
    });
  });

  it('[DATA-FAC-02] Control acces RBAC pe endpoint-urile de administrare facilități', () => {
    cy.getAuthToken(CY_USERS.student1.email).then((studentToken) => {
      cy.request({
        method: 'POST',
        url: `${API_BASE}/facilities`,
        headers: { Authorization: `Bearer ${studentToken}` },
        body: { name: 'Teren Neautorizat', type: 'TENNIS', maxCapacity: 1, isExclusive: true },
        failOnStatusCode: false,
      }).its('status').should('eq', 403);

      cy.request({
        method: 'DELETE',
        url: `${API_BASE}/facilities/fc000001-aaaa-4b00-8000-000000000001`,
        headers: { Authorization: `Bearer ${studentToken}` },
        failOnStatusCode: false,
      }).its('status').should('eq', 403);
    });

    cy.getAuthToken(CY_USERS.prof1.email).then((profToken) => {
      cy.request({
        method: 'PUT',
        url: `${API_BASE}/facilities/fc000001-aaaa-4b00-8000-000000000001`,
        headers: { Authorization: `Bearer ${profToken}` },
        body: { name: 'Editat Prof' },
        failOnStatusCode: false,
      }).its('status').should('eq', 403);
    });

    cy.request({
      method: 'POST',
      url: `${API_BASE}/facilities`,
      body: { name: 'Anonim', type: 'TENNIS' },
      failOnStatusCode: false,
    }).its('status').should('eq', 401);
  });
});
