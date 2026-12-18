import {
  API_BASE,
  CY_FACILITIES,
  CY_USERS,
  DAYS,
  getTomorrowInfo,
} from '../support/testConstants';

describe('Recepție Check-in PIN, No-Show și Blocaje Didactice (Testiny TC-65, TC-66, TC-69, TC-78, TC-79, TC-86)', () => {
  beforeEach(() => {
    cy.task('resetCypressFixtures');
    cy.visit('/');
  });

  it('[TC-65, TC-66] Validare pozitivă și negativă check-in PIN la recepție – admin', () => {
    const tomorrow = getTomorrowInfo();

    // Pregătim o rezervare viitoare (mâine) pentru Student 1
    cy.loginAs(CY_USERS.student1.email);
    cy.selectFacility(CY_FACILITIES.exclusive.name);
    cy.goToTomorrowWeekIfNeeded();
    cy.bookSlotCell(tomorrow.dayIndex, '16:00').then((futurePin) => {
      cy.logout();

      // Pregătim o rezervare expirată (ieri) și una în fereastra activă de check-in (±15 min)
      cy.task('seedPastBookingForNoShow', {
        userId: CY_USERS.student2.id,
        facilityId: CY_FACILITIES.exclusive.id,
        hour: '10:00',
        daysAgo: 1,
      }).then((pastSeeded) => {
        const past = pastSeeded as { bookingId: string; pinCode: string };

        cy.task('seedCheckInWindowBooking', {
          userId: CY_USERS.student3.id,
          facilityId: CY_FACILITIES.exclusive.id,
        }).then((windowSeeded) => {
          const active = windowSeeded as { bookingId: string; pinCode: string };

          cy.loginAs(CY_USERS.admin.email);
          cy.switchTab('Recepție & Didactic');

          // [TC-66 - Pas 1] PIN gol
          cy.contains('button[type="submit"]', 'Validează PIN').click();
          cy.get('input[placeholder="Cod PIN 4 cifre"]:invalid').should('exist');

          // [TC-66 - Pas 3] PIN format greșit "12a" (UI pattern + verificare API)
          cy.get('input[placeholder="Cod PIN 4 cifre"]').type('12a');
          cy.contains('button[type="submit"]', 'Validează PIN').click();
          cy.get('input[placeholder="Cod PIN 4 cifre"]:invalid').should('exist');

          cy.getAuthToken(CY_USERS.admin.email).then((adminToken) => {
            cy.request({
              method: 'POST',
              url: `${API_BASE}/bookings/check-in`,
              headers: { Authorization: `Bearer ${adminToken}` },
              body: { pinCode: '12a' },
              failOnStatusCode: false,
            }).then((res) => {
              expect(res.status).to.eq(400);
              expect(res.body.error).to.contain('patru cifre');
            });
          });

          // [TC-66 - Pas 2] PIN inexistent "0000"
          cy.get('input[placeholder="Cod PIN 4 cifre"]').clear().type('0000');
          cy.contains('button[type="submit"]', 'Validează PIN').click();
          cy.contains('Cod PIN invalid sau rezervare deja validată.').should('be.visible');

          // [BUG-4] PIN-ul pentru o rezervare viitoare (mâine) este respins (409)
          cy.intercept('POST', `${API_BASE}/bookings/check-in`).as('earlyCheckIn');
          cy.get('input[placeholder="Cod PIN 4 cifre"]').clear().type(futurePin);
          cy.contains('button[type="submit"]', 'Validează PIN').click();
          cy.wait('@earlyCheckIn').its('response.statusCode').should('eq', 409);
          cy.contains('cel mult 15 minute înainte').should('be.visible');

          // [BUG-4] PIN-ul pentru o rezervare expirată (ieri) este respins (409)
          cy.intercept('POST', `${API_BASE}/bookings/check-in`).as('lateCheckIn');
          cy.get('input[placeholder="Cod PIN 4 cifre"]').clear().type(past.pinCode);
          cy.contains('button[type="submit"]', 'Validează PIN').click();
          cy.wait('@lateCheckIn').its('response.statusCode').should('eq', 409);
          cy.contains('Fereastra de check-in').should('be.visible');

          // [TC-65] Validare pozitivă cu PIN în fereastra permisă (-15/+15 min)
          cy.intercept('POST', `${API_BASE}/bookings/check-in`).as('checkInReq');
          cy.get('input[placeholder="Cod PIN 4 cifre"]').clear().type(active.pinCode);
          cy.contains('button[type="submit"]', 'Validează PIN').click();

          cy.wait('@checkInReq').then((interception) => {
            expect(interception.response?.statusCode).to.eq(200);
            const bookingId = String(interception.response?.body?.id);
            expect(bookingId).to.eq(active.bookingId);
            expect(interception.response?.body?.status).to.eq('CHECKED_IN');

            cy.contains(`Validat: ${CY_USERS.student3.fullName}`).should('be.visible');

            // Verificare persistare CHECKED_IN și check_in_at în Supabase
            cy.task('getDbVerification', { bookingId }).then((dbRes) => {
              const data = dbRes as { booking: { status: string; checkInAt: string | null } };
              expect(data.booking.status).to.eq('CHECKED_IN');
              expect(data.booking.checkInAt).to.be.a('string');
            });
          });

          // [BUG-5] Rezervarea deja CHECKED_IN nu poate fi anulată prin API (409)
          cy.getAuthToken(CY_USERS.student3.email).then((studentToken) => {
            cy.request({
              method: 'PATCH',
              url: `${API_BASE}/bookings/${active.bookingId}/cancel`,
              headers: { Authorization: `Bearer ${studentToken}` },
              failOnStatusCode: false,
            }).then((res) => {
              expect(res.status).to.eq(409);
              expect(res.body.error).to.contain('check-in efectuat');
            });
          });

          // [TC-66 - Pas 4] Re-utilizarea aceluiași PIN deja validat este respinsă
          cy.get('input[placeholder="Cod PIN 4 cifre"]').clear().type(active.pinCode);
          cy.contains('button[type="submit"]', 'Validează PIN').click();
          cy.contains('Cod PIN invalid sau rezervare deja validată.').should('be.visible');
        });
      });
    });
  });

  it('[TC-69] Marcare no-show a unui student la recepție și penalizare 30 de zile – admin', () => {
    const tomorrow = getTomorrowInfo();

    // 1. Rezervare viitoare -> butonul Marchează No-Show afișează regula de 15 minute
    cy.loginAs(CY_USERS.student1.email);
    cy.selectFacility(CY_FACILITIES.exclusive.name);
    cy.goToTomorrowWeekIfNeeded();
    cy.bookSlotCell(tomorrow.dayIndex, '17:00');
    cy.logout();

    // 2. Seed rezervare expirată de ieri pentru a testa marcarea reală No-Show
    cy.task('seedPastBookingForNoShow', {
      userId: CY_USERS.student2.id,
      facilityId: CY_FACILITIES.exclusive.id,
    }).then((seeded) => {
      const past = seeded as { bookingId: string; pinCode: string; bookingDate: string };

      cy.loginAs(CY_USERS.admin.email);
      cy.switchTab('Recepție & Didactic');

      // Pe rezervarea de mâine, refuză cu mesajul de 15 minute
      cy.contains(CY_USERS.student1.fullName)
        .parent()
        .parent()
        .contains('button', 'Marchează No-Show')
        .click();
      cy.get('[role="alert"]').should('contain.text', '15 minute de la începerea slotului');

      // Pe rezervarea expirată, marchează No-Show cu succes
      cy.intercept('POST', `${API_BASE}/bookings/${past.bookingId}/no-show`).as('noShowReq');
      cy.contains(past.pinCode)
        .closest('div')
        .contains('button', 'Marchează No-Show')
        .click();

      cy.wait('@noShowReq').its('response.statusCode').should('eq', 200);
      cy.contains(past.pinCode).should('not.exist');

      // Verificăm în Rezervările Mele starea No-show și penalizarea în Supabase (30 zile)
      cy.switchTab('Rezervările Mele');
      cy.contains(CY_USERS.student2.fullName).should('be.visible');
      cy.contains('No-show').should('be.visible');

      cy.task('getDbVerification', {
        bookingId: past.bookingId,
        userId: CY_USERS.student2.id,
      }).then((dbRes) => {
        const data = dbRes as {
          booking: { status: string };
          penalties: Array<{ bookingId: string; expiresAt: string }>;
        };
        expect(data.booking.status).to.eq('NO_SHOW');
        expect(data.penalties).to.have.length(1);
        expect(data.penalties[0].bookingId).to.eq(past.bookingId);
        const daysValid = (Date.parse(data.penalties[0].expiresAt) - Date.now()) / (1000 * 60 * 60 * 24);
        expect(daysValid).to.be.greaterThan(29);
      });
    });
  });

  it('[TC-78, TC-86, TC-79] Blocare orar didactic recurent (profesor & admin) și ștergere blocaj', () => {
    const tomorrow = getTomorrowInfo();

    // [TC-78] Profesorul creează blocaj didactic pe 18:00
    cy.loginAs(CY_USERS.prof1.email);
    cy.switchTab('Recepție & Didactic');

    cy.contains('label', 'Facilitate').parent().find('select').select(CY_FACILITIES.exclusive.id);
    cy.contains('label', 'Ziua săptămânii').parent().find('select').select(String(tomorrow.dayIndex));
    cy.contains('label', 'Interval orar').parent().find('select').select('18:00');
    cy.contains('label', 'Denumire curs / grupă').parent().find('input').type('Baschet Semestrial Prof');
    cy.contains('label', 'Data început semestru').parent().find('input').type(tomorrow.dateStr);
    cy.contains('label', 'Data sfârșit semestru').parent().find('input').type(tomorrow.dateStr);

    cy.intercept('POST', `${API_BASE}/academic-blocks`).as('createBlockProf');
    cy.contains('button[type="submit"]', 'Blochează Slot Semestrial').click();
    cy.wait('@createBlockProf').its('response.statusCode').should('eq', 201);
    cy.contains(`Blocaj didactic adăugat pentru ${DAYS[tomorrow.dayIndex]}, ora 18:00.`).should('be.visible');
    cy.contains('Baschet Semestrial Prof').should('be.visible');

    // Verificăm în Calendar Orar că apare Curs USV
    cy.switchTab('Calendar Orar');
    cy.selectFacility(CY_FACILITIES.exclusive.name);
    cy.goToTomorrowWeekIfNeeded();
    cy.contains('tbody tr', '18:00')
      .find('td')
      .eq(tomorrow.dayIndex + 1)
      .should('contain.text', 'Curs USV');

    // Alt profesor nu vede buton de ștergere pentru blocajul creat de Prof 1
    cy.logout();
    cy.loginAs(CY_USERS.prof2.email);
    cy.switchTab('Recepție & Didactic');
    cy.contains('Baschet Semestrial Prof')
      .closest('div')
      .find('button[title="Șterge blocajul"]')
      .should('not.exist');
    cy.logout();

    // [TC-86] Admin creează blocaj didactic pe 19:00
    cy.loginAs(CY_USERS.admin.email);
    cy.switchTab('Recepție & Didactic');
    cy.contains('label', 'Facilitate').parent().find('select').select(CY_FACILITIES.exclusive.id);
    cy.contains('label', 'Ziua săptămânii').parent().find('select').select(String(tomorrow.dayIndex));
    cy.contains('label', 'Interval orar').parent().find('select').select('19:00');
    cy.contains('label', 'Denumire curs / grupă').parent().find('input').type('Competiție Campus Admin');
    cy.contains('label', 'Data început semestru').parent().find('input').type(tomorrow.dateStr);
    cy.contains('label', 'Data sfârșit semestru').parent().find('input').type(tomorrow.dateStr);

    cy.intercept('POST', `${API_BASE}/academic-blocks`).as('createBlockAdmin');
    cy.contains('button[type="submit"]', 'Blochează Slot Semestrial').click();
    cy.wait('@createBlockAdmin').its('response.statusCode').should('eq', 201);
    cy.contains('Competiție Campus Admin').should('be.visible');

    cy.switchTab('Calendar Orar');
    cy.selectFacility(CY_FACILITIES.exclusive.name);
    cy.goToTomorrowWeekIfNeeded();
    cy.contains('tbody tr', '19:00')
      .find('td')
      .eq(tomorrow.dayIndex + 1)
      .should('contain.text', 'Curs USV');
    cy.logout();

    // [TC-79] Profesorul își șterge propriul blocaj -> dispare din listă și revine Rezervă în orar
    cy.loginAs(CY_USERS.prof1.email);
    cy.switchTab('Recepție & Didactic');
    cy.intercept('DELETE', `${API_BASE}/academic-blocks/*`).as('deleteBlockReq');
    cy.contains('Baschet Semestrial Prof')
      .closest('div')
      .find('button[title="Șterge blocajul"]')
      .click();
    cy.wait('@deleteBlockReq').its('response.statusCode').should('eq', 204);
    cy.contains('Baschet Semestrial Prof').should('not.exist');

    cy.switchTab('Calendar Orar');
    cy.selectFacility(CY_FACILITIES.exclusive.name);
    cy.goToTomorrowWeekIfNeeded();
    cy.contains('tbody tr', '18:00')
      .find('td')
      .eq(tomorrow.dayIndex + 1)
      .should('contain.text', 'Rezervă');
  });
});
