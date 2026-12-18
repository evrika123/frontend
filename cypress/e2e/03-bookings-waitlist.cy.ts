import {
  API_BASE,
  CY_FACILITIES,
  CY_USERS,
  DAYS,
  getTodayInfo,
  getTomorrowInfo,
  getYesterdayDateStr,
} from '../support/testConstants';

describe('Rezervări, Waitlist, Sloturi Blocate/Trecute și Dashboard-uri (Testiny TC-70 – TC-72, TC-74 – TC-77, TC-80, TC-81, TC-87, TC-88)', () => {
  beforeEach(() => {
    cy.task('resetCypressFixtures');
    cy.visit('/');
  });

  it('[TC-74] Rezervarea unei facilități exclusive și a unei facilități concurente (student)', () => {
    const tomorrow = getTomorrowInfo();

    cy.loginAs(CY_USERS.student1.email);
    cy.selectFacility(CY_FACILITIES.exclusive.name);
    cy.goToTomorrowWeekIfNeeded();
    cy.bookSlotCell(tomorrow.dayIndex, '10:00');
    cy.contains('tbody tr', '10:00')
      .find('td')
      .eq(tomorrow.dayIndex + 1)
      .should('contain.text', 'Rezervat');

    // Alt student vede slotul ca Ocupat
    cy.logout();
    cy.loginAs(CY_USERS.student2.email);
    cy.selectFacility(CY_FACILITIES.exclusive.name);
    cy.goToTomorrowWeekIfNeeded();
    cy.contains('tbody tr', '10:00')
      .find('td')
      .eq(tomorrow.dayIndex + 1)
      .should('contain.text', 'Ocupat');

    // Facilitate concurentă (maxCapacity=2 -> devine 1/2 libere)
    cy.selectFacility(CY_FACILITIES.concurrent.name);
    cy.contains('tbody tr', '11:00')
      .find('td')
      .eq(tomorrow.dayIndex + 1)
      .should('contain.text', '2/2 libere');
    cy.bookSlotCell(tomorrow.dayIndex, '11:00');
    cy.contains('tbody tr', '11:00')
      .find('td')
      .eq(tomorrow.dayIndex + 1)
      .should('contain.text', 'Rezervat (1/2)');
  });

  it('[TC-75] Rezervarea pe un interval de timp deja trecut este blocată (UI și API)', () => {
    const today = getTodayInfo();
    const yesterday = getYesterdayDateStr();
    const currentHour = new Date().getHours();

    cy.loginAs(CY_USERS.student1.email);
    cy.selectFacility(CY_FACILITIES.exclusive.name);

    if (currentHour >= 9) {
      cy.contains('tbody tr', '08:00')
        .find('td')
        .eq(today.dayIndex + 1)
        .within(() => {
          cy.contains('Trecut').should('be.visible');
          cy.get('button').should('not.exist');
        });
    }

    cy.getAuthToken(CY_USERS.student1.email).then((token) => {
      cy.request({
        method: 'POST',
        url: `${API_BASE}/bookings`,
        headers: { Authorization: `Bearer ${token}` },
        body: {
          facilityId: CY_FACILITIES.exclusive.id,
          dayIndex: (today.dayIndex + 6) % 7,
          hour: '10:00',
          bookingDate: yesterday,
        },
        failOnStatusCode: false,
      }).then((res) => {
        expect(res.status).to.eq(400);
        expect(res.body.error).to.contain('dată trecută');
      });

      if (currentHour >= 9) {
        cy.request({
          method: 'POST',
          url: `${API_BASE}/bookings`,
          headers: { Authorization: `Bearer ${token}` },
          body: {
            facilityId: CY_FACILITIES.exclusive.id,
            dayIndex: today.dayIndex,
            hour: '08:00',
            bookingDate: today.dateStr,
          },
          failOnStatusCode: false,
        }).then((res) => {
          expect(res.status).to.eq(409);
          expect(res.body.error).to.contain('trecut deja');
        });
      }
    });
  });

  it('[TC-77] Rezervarea unui loc care are alocat un „Curs USV” este respinsă', () => {
    const tomorrow = getTomorrowInfo();

    cy.getAuthToken(CY_USERS.prof1.email).then((profToken) => {
      cy.request({
        method: 'POST',
        url: `${API_BASE}/academic-blocks`,
        headers: { Authorization: `Bearer ${profToken}` },
        body: {
          facilityId: CY_FACILITIES.exclusive.id,
          dayIndex: tomorrow.dayIndex,
          hour: '12:00',
          courseName: 'Curs Sport Cypress TC-77',
          startDate: tomorrow.dateStr,
          endDate: tomorrow.dateStr,
        },
      }).its('status').should('eq', 201);
    });

    cy.loginAs(CY_USERS.student1.email);
    cy.selectFacility(CY_FACILITIES.exclusive.name);
    cy.goToTomorrowWeekIfNeeded();
    cy.contains('tbody tr', '12:00')
      .find('td')
      .eq(tomorrow.dayIndex + 1)
      .within(() => {
        cy.contains('Curs USV').should('be.visible');
        cy.get('button').should('not.exist');
      });

    cy.getAuthToken(CY_USERS.student1.email).then((studentToken) => {
      cy.request({
        method: 'POST',
        url: `${API_BASE}/bookings`,
        headers: { Authorization: `Bearer ${studentToken}` },
        body: {
          facilityId: CY_FACILITIES.exclusive.id,
          dayIndex: tomorrow.dayIndex,
          hour: '12:00',
          bookingDate: tomorrow.dateStr,
        },
        failOnStatusCode: false,
      }).then((res) => {
        expect(res.status).to.eq(409);
        expect(res.body.error).to.contain('blocat pentru activități didactice');
      });
    });
  });

  it('[TC-76, TC-71, TC-70, TC-72] Waitlist poziții #1 și #2, vizibilitate student vs admin & comparare cu DB', () => {
    const tomorrow = getTomorrowInfo();

    // Student 1 ocupă slotul
    cy.loginAs(CY_USERS.student1.email);
    cy.selectFacility(CY_FACILITIES.exclusive.name);
    cy.goToTomorrowWeekIfNeeded();
    cy.bookSlotCell(tomorrow.dayIndex, '13:00');
    cy.logout();

    // Student 2 intră pe lista de așteptare (poziția #1)
    cy.loginAs(CY_USERS.student2.email);
    cy.selectFacility(CY_FACILITIES.exclusive.name);
    cy.goToTomorrowWeekIfNeeded();
    cy.intercept('POST', `${API_BASE}/waitlist`).as('waitlist1');
    cy.contains('tbody tr', '13:00')
      .find('td')
      .eq(tomorrow.dayIndex + 1)
      .should('contain.text', 'Ocupat');
    cy.clickSlotCell(tomorrow.dayIndex, '13:00');
    cy.get('[role="dialog"]').should('contain.text', 'Slot ocupat');
    cy.get('[role="dialog"]').contains('button', 'Intră pe lista de așteptare').click();
    cy.wait('@waitlist1').its('response.statusCode').should('eq', 201);
    cy.get('[role="dialog"]').should('contain.text', '#1');
    cy.get('[role="dialog"]').contains('button', 'Închide').click();
    cy.logout();

    // Student 3 intră pe lista de așteptare (poziția #2) -> [TC-71]
    cy.loginAs(CY_USERS.student3.email);
    cy.selectFacility(CY_FACILITIES.exclusive.name);
    cy.goToTomorrowWeekIfNeeded();
    cy.intercept('POST', `${API_BASE}/waitlist`).as('waitlist2');
    cy.clickSlotCell(tomorrow.dayIndex, '13:00');
    cy.get('[role="dialog"]').contains('button', 'Intră pe lista de așteptare').click();
    cy.wait('@waitlist2').its('response.statusCode').should('eq', 201);
    cy.get('[role="dialog"]').should('contain.text', '#2');
    cy.get('[role="dialog"]').contains('button', 'Închide').click();

    // [TC-71] Studentul vede doar propria poziție (#2), fără datele altor studenți
    cy.switchTab('Rezervările Mele');
    cy.contains('Poziția pe lista de așteptare').should('be.visible');
    cy.contains(`${CY_FACILITIES.exclusive.name} (${tomorrow.dateStr}, ${DAYS[tomorrow.dayIndex]}, 13:00)`).should('be.visible');
    cy.contains('Poziția #2').should('be.visible');
    cy.contains(CY_USERS.student2.fullName).should('not.exist');
    cy.contains(CY_USERS.student1.fullName).should('not.exist');
    cy.logout();

    // [TC-70, TC-72] Admin vede toți studenții în așteptare în ordine (#1, #2) + verificare cu DB
    cy.loginAs(CY_USERS.admin.email);
    cy.switchTab('Rezervările Mele');
    cy.contains('Poziția pe lista de așteptare')
      .closest('section')
      .within(() => {
        cy.contains(CY_USERS.student2.fullName).should('be.visible');
        cy.contains('Poziția #1').should('be.visible');
        cy.contains(CY_USERS.student3.fullName).should('be.visible');
        cy.contains('Poziția #2').should('be.visible');
      });

    cy.task('getDbVerification', {
      facilityId: CY_FACILITIES.exclusive.id,
      bookingDate: tomorrow.dateStr,
    }).then((dbRes) => {
      const result = dbRes as { waitlist: Array<{ position: number; status: string; fullName: string }> };
      const waiting = result.waitlist.filter((w) => w.status === 'WAITING');
      expect(waiting).to.have.length(2);
      expect(waiting[0]).to.include({ position: 1, fullName: CY_USERS.student2.fullName });
      expect(waiting[1]).to.include({ position: 2, fullName: CY_USERS.student3.fullName });
    });
  });

  it('[TC-80, TC-88, TC-81, TC-87] Dashboard și secțiuni dedicate student vs admin & anulare cu promovare', () => {
    const tomorrow = getTomorrowInfo();

    // Student 1 creează rezervare și Student 2 se înscrie pe waitlist
    cy.loginAs(CY_USERS.student1.email);
    cy.selectFacility(CY_FACILITIES.exclusive.name);
    cy.goToTomorrowWeekIfNeeded();
    cy.bookSlotCell(tomorrow.dayIndex, '15:00').then((pin1) => {
      // [TC-80, TC-88] Dashboard individual student
      cy.switchTab('Rezervările Mele');
      cy.contains('Cotă rezervări active').parent().should('contain.text', '1 / 2');
      cy.contains('Listă de așteptare').parent().should('contain.text', '0');
      cy.contains('Penalizări (No-Show)').parent().should('contain.text', '0 / 2');
      cy.contains('Rezervările mele & coduri PIN')
        .closest('section')
        .within(() => {
          cy.contains(CY_FACILITIES.exclusive.name).should('be.visible');
          cy.contains(tomorrow.dateStr).should('be.visible');
          cy.contains(`PIN: ${pin1}`).should('be.visible');
          cy.contains('Confirmată').should('be.visible');
        });
    });

    // Student 2 intră pe waitlist
    cy.logout();
    cy.loginAs(CY_USERS.student2.email);
    cy.selectFacility(CY_FACILITIES.exclusive.name);
    cy.goToTomorrowWeekIfNeeded();
    cy.clickSlotCell(tomorrow.dayIndex, '15:00');
    cy.get('[role="dialog"]').contains('button', 'Intră pe lista de așteptare').click();
    cy.get('[role="dialog"]').contains('button', 'Închide').click();
    cy.logout();

    // [TC-81, TC-87] Admin vede datele generale din campus
    cy.loginAs(CY_USERS.admin.email);
    cy.switchTab('Rezervările Mele');
    cy.contains('Rezervări active în campus').should('be.visible');
    cy.contains('Penalizări active în campus').should('be.visible');
    cy.contains('Toate rezervările & coduri PIN')
      .closest('section')
      .within(() => {
        cy.contains(CY_USERS.student1.fullName).should('be.visible');
        cy.contains(CY_FACILITIES.exclusive.name).should('be.visible');
      });
    cy.logout();

    // Student 1 anulează -> cota devine 0 / 2, iar Student 2 este promovat automat!
    cy.loginAs(CY_USERS.student1.email);
    cy.switchTab('Rezervările Mele');
    cy.on('window:confirm', () => true);
    cy.contains('button', 'Anulează').first().click();
    cy.contains('Cotă rezervări active').parent().should('contain.text', '0 / 2');
    cy.contains('Anulată').should('be.visible');
    cy.logout();

    cy.loginAs(CY_USERS.student2.email);
    cy.switchTab('Rezervările Mele');
    cy.contains('Cotă rezervări active').parent().should('contain.text', '1 / 2');
    cy.contains(CY_FACILITIES.exclusive.name).should('be.visible');
    cy.contains('Confirmată').should('be.visible');
  });
});
