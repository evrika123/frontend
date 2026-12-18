import {
  API_BASE,
  CY_FACILITIES,
  CY_USERS,
  DEMO_PASSWORD,
  getTodayInfo,
  getTomorrowInfo,
} from '../support/testConstants';

describe('Testuri Extinse de Date, Limite, Concurență, Penalizări și Securitate RBAC', () => {
  beforeEach(() => {
    cy.task('resetCypressFixtures');
    cy.visit('/');
  });

  it('[DATA-BOOK-01] Cotă maximă 2 rezervări active simultan și eliberare la anulare', () => {
    const tomorrow = getTomorrowInfo();

    cy.loginAs(CY_USERS.student1.email);
    cy.selectFacility(CY_FACILITIES.exclusive.name);
    cy.goToTomorrowWeekIfNeeded();

    cy.bookSlotCell(tomorrow.dayIndex, '09:00');
    cy.bookSlotCell(tomorrow.dayIndex, '10:00');

    // A 3-a rezervare trebuie refuzată cu mesajul de limită
    cy.intercept('POST', `${API_BASE}/bookings`).as('thirdBooking');
    cy.clickSlotCell(tomorrow.dayIndex, '11:00');
    cy.get('[role="dialog"]').contains('button', 'Confirmă').click();
    cy.wait('@thirdBooking').its('response.statusCode').should('eq', 409);
    cy.get('[role="dialog"] [role="alert"]').should('contain.text', 'limita de două rezervări active');
    cy.get('[role="dialog"] button[aria-label="Închide"]').click();

    // Anulăm prima rezervare -> cota scade la 1/2 -> a 3-a rezervare reușește
    cy.switchTab('Rezervările Mele');
    cy.on('window:confirm', () => true);
    cy.intercept('PATCH', `${API_BASE}/bookings/*/cancel`).as('cancelBook01');
    cy.contains('button', 'Anulează').first().click();
    cy.wait('@cancelBook01').its('response.statusCode').should('eq', 200);
    cy.contains('Cotă rezervări active').parent().should('contain.text', '1 / 2');

    cy.switchTab('Calendar Orar');
    cy.selectFacility(CY_FACILITIES.exclusive.name);
    cy.goToTomorrowWeekIfNeeded();
    cy.bookSlotCell(tomorrow.dayIndex, '11:00');

    cy.switchTab('Rezervările Mele');
    cy.contains('Cotă rezervări active').parent().should('contain.text', '2 / 2');
  });

  it('[DATA-BOOK-02] Prevenire dublă rezervare pe același slot și re-rezervare după anulare', () => {
    const tomorrow = getTomorrowInfo();

    cy.loginAs(CY_USERS.student1.email);
    cy.selectFacility(CY_FACILITIES.concurrent.name);
    cy.goToTomorrowWeekIfNeeded();

    cy.bookSlotCell(tomorrow.dayIndex, '14:00').then((firstPin) => {
      // Click pe slotul propriu din calendar afișează PIN-ul existent fără buton Confirmă
      cy.clickSlotCell(tomorrow.dayIndex, '14:00');
      cy.get('[role="dialog"]').should('contain.text', firstPin);
      cy.get('[role="dialog"]').contains('button', 'Confirmă').should('not.exist');
      cy.get('[role="dialog"]').contains('button', 'Închide').click();

      // Cerere API directă duplicat -> 409
      cy.getAuthToken(CY_USERS.student1.email).then((token) => {
        cy.request({
          method: 'POST',
          url: `${API_BASE}/bookings`,
          headers: { Authorization: `Bearer ${token}` },
          body: {
            facilityId: CY_FACILITIES.concurrent.id,
            dayIndex: tomorrow.dayIndex,
            hour: '14:00',
            bookingDate: tomorrow.dateStr,
          },
          failOnStatusCode: false,
        }).then((res) => {
          expect(res.status).to.eq(409);
          expect(res.body.error).to.contain('Există deja o rezervare');
        });
      });

      // Anulează, apoi re-rezervă același slot -> primește PIN nou
      cy.switchTab('Rezervările Mele');
      cy.on('window:confirm', () => true);
      cy.contains('button', 'Anulează').first().click();
      cy.contains('Anulată').should('be.visible');

      cy.switchTab('Calendar Orar');
      cy.selectFacility(CY_FACILITIES.concurrent.name);
      cy.goToTomorrowWeekIfNeeded();
      cy.bookSlotCell(tomorrow.dayIndex, '14:00').then((newPin) => {
        expect(newPin).to.match(/^\d{4}$/);
      });
    });
  });

  it('[DATA-BOOK-03] Capacitate concurentă (2/2 -> 1/2 -> Ocupat) și promovare waitlist la anulare', () => {
    const tomorrow = getTomorrowInfo();

    // Student 1 ocupă 1 din 2 locuri
    cy.loginAs(CY_USERS.student1.email);
    cy.selectFacility(CY_FACILITIES.concurrent.name);
    cy.goToTomorrowWeekIfNeeded();
    cy.bookSlotCell(tomorrow.dayIndex, '15:00');
    cy.logout();

    // Student 2 vede 1/2 libere și ocupă al 2-lea loc
    cy.loginAs(CY_USERS.student2.email);
    cy.selectFacility(CY_FACILITIES.concurrent.name);
    cy.goToTomorrowWeekIfNeeded();
    cy.contains('tbody tr', '15:00')
      .find('td')
      .eq(tomorrow.dayIndex + 1)
      .should('contain.text', '1/2 libere');
    cy.bookSlotCell(tomorrow.dayIndex, '15:00');
    cy.logout();

    // Student 3 vede slotul Ocupat și intră pe waitlist
    cy.loginAs(CY_USERS.student3.email);
    cy.selectFacility(CY_FACILITIES.concurrent.name);
    cy.goToTomorrowWeekIfNeeded();
    cy.contains('tbody tr', '15:00')
      .find('td')
      .eq(tomorrow.dayIndex + 1)
      .should('contain.text', 'Ocupat');
    cy.clickSlotCell(tomorrow.dayIndex, '15:00');
    cy.get('[role="dialog"]').contains('button', 'Intră pe lista de așteptare').click();
    cy.get('[role="dialog"]').should('contain.text', '#1');
    cy.get('[role="dialog"]').contains('button', 'Închide').click();
    cy.logout();

    // Student 1 anulează -> Student 3 este promovat automat pe locul eliberat
    cy.loginAs(CY_USERS.student1.email);
    cy.switchTab('Rezervările Mele');
    cy.on('window:confirm', () => true);
    cy.contains('button', 'Anulează').first().click();
    cy.contains('Anulată').should('be.visible');
    cy.logout();

    cy.loginAs(CY_USERS.student3.email);
    cy.switchTab('Rezervările Mele');
    cy.contains(CY_FACILITIES.concurrent.name).should('be.visible');
    cy.contains('Confirmată').should('be.visible');
  });

  it('[DATA-BOOK-04] A doua penalizare No-Show suspendă automat contul pentru 14 zile', () => {
    cy.task('seedPastBookingForNoShow', {
      userId: CY_USERS.student1.id,
      facilityId: CY_FACILITIES.exclusive.id,
      hour: '10:00',
      daysAgo: 1,
    }).then((b1) => {
      const booking1 = b1 as { bookingId: string; pinCode: string };

      cy.task('seedPastBookingForNoShow', {
        userId: CY_USERS.student1.id,
        facilityId: CY_FACILITIES.exclusive.id,
        hour: '11:00',
        daysAgo: 1,
      }).then((b2) => {
        const booking2 = b2 as { bookingId: string; pinCode: string };

        cy.loginAs(CY_USERS.admin.email);
        cy.switchTab('Recepție & Didactic');

        cy.intercept('POST', `${API_BASE}/bookings/*/no-show`).as('markNoShowReq');
        cy.contains(booking1.pinCode).closest('div').contains('button', 'Marchează No-Show').click();
        cy.wait('@markNoShowReq').its('response.statusCode').should('eq', 200);

        cy.contains(booking2.pinCode).closest('div').contains('button', 'Marchează No-Show').click();
        cy.wait('@markNoShowReq').its('response.statusCode').should('eq', 200);

        // Verificăm în DB cele 2 penalizări și suspendarea automată
        cy.task('getDbVerification', { userId: CY_USERS.student1.id }).then((dbRes) => {
          const data = dbRes as {
            user: { isSuspendedUntil: string | null };
            penalties: Array<{ bookingId: string }>;
          };
          expect(data.penalties).to.have.length(2);
          expect(data.user.isSuspendedUntil).to.be.a('string');
          const daysSuspended =
            (Date.parse(data.user.isSuspendedUntil as string) - Date.now()) / (1000 * 60 * 60 * 24);
          expect(daysSuspended).to.be.greaterThan(13);
        });

        // Studentul suspendat este blocat la login
        cy.logout();
        cy.intercept('POST', `${API_BASE}/auth/login`).as('blockedLogin');
        cy.get('input[type="email"]').clear().type(CY_USERS.student1.email);
        cy.get('input[type="password"]').clear().type(DEMO_PASSWORD);
        cy.contains('button[type="submit"]', 'Conectare').click();
        cy.wait('@blockedLogin').its('response.statusCode').should('eq', 403);
        cy.get('[role="alert"]').should('contain.text', 'Cont suspendat temporar');
      });
    });
  });

  it('[DATA-BOOK-05] Validări de date, zi a săptămânii, ore invalide și query weekly-slots', () => {
    const tomorrow = getTomorrowInfo();
    const wrongDayIndex = (tomorrow.dayIndex + 1) % 7;

    cy.getAuthToken(CY_USERS.student1.email).then((token) => {
      const invalidCases: Array<{ body: Record<string, unknown>; status: number; err: string }> = [
        {
          body: { facilityId: 'invalid-uuid', dayIndex: tomorrow.dayIndex, hour: '10:00', bookingDate: tomorrow.dateStr },
          status: 400,
          err: 'Facilitatea selectată',
        },
        {
          body: { facilityId: CY_FACILITIES.exclusive.id, dayIndex: 7, hour: '10:00', bookingDate: tomorrow.dateStr },
          status: 400,
          err: 'Ziua săptămânii',
        },
        {
          body: { facilityId: CY_FACILITIES.exclusive.id, dayIndex: -1, hour: '10:00', bookingDate: tomorrow.dateStr },
          status: 400,
          err: 'Ziua săptămânii',
        },
        {
          body: { facilityId: CY_FACILITIES.exclusive.id, dayIndex: tomorrow.dayIndex, hour: '10:00', bookingDate: '2026-02-30' },
          status: 400,
          err: 'nu este validă',
        },
        {
          body: { facilityId: CY_FACILITIES.exclusive.id, dayIndex: wrongDayIndex, hour: '10:00', bookingDate: tomorrow.dateStr },
          status: 400,
          err: 'nu corespunde zilei săptămânii',
        },
        {
          body: { facilityId: CY_FACILITIES.exclusive.id, dayIndex: tomorrow.dayIndex, hour: '25:00', bookingDate: tomorrow.dateStr },
          status: 400,
          err: 'formatul HH:mm',
        },
        {
          body: { facilityId: CY_FACILITIES.exclusive.id, dayIndex: tomorrow.dayIndex, hour: '03:00', bookingDate: tomorrow.dateStr },
          status: 404,
          err: 'Slotul orar nu există',
        },
      ];

      for (const tc of invalidCases) {
        cy.request({
          method: 'POST',
          url: `${API_BASE}/bookings`,
          headers: { Authorization: `Bearer ${token}` },
          body: tc.body,
          failOnStatusCode: false,
        }).then((res) => {
          expect(res.status).to.eq(tc.status);
          expect(res.body.error).to.contain(tc.err);
        });
      }
    });

    // Validare parametru weekly-slots
    cy.request({
      method: 'GET',
      url: `${API_BASE}/facilities/${CY_FACILITIES.exclusive.id}/weekly-slots`,
      failOnStatusCode: false,
    }).its('status').should('eq', 400);

    const eightDates = Array.from({ length: 8 }, (_, idx) => {
      const d = new Date();
      d.setDate(d.getDate() + idx);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    }).join(',');
    cy.request({
      method: 'GET',
      url: `${API_BASE}/facilities/${CY_FACILITIES.exclusive.id}/weekly-slots?dates=${eightDates}`,
      failOnStatusCode: false,
    }).its('status').should('eq', 400);
  });

  it('[DATA-WAIT-01] Validări negative pe lista de așteptare (slot liber, dublă înscriere, curs didactic, rezervare proprie)', () => {
    const tomorrow = getTomorrowInfo();

    cy.getAuthToken(CY_USERS.student1.email).then((s1Token) => {
      cy.getAuthToken(CY_USERS.student2.email).then((s2Token) => {
        cy.getAuthToken(CY_USERS.prof1.email).then((profToken) => {
          // 1. Waitlist pe slot liber -> 409
          cy.request({
            method: 'POST',
            url: `${API_BASE}/waitlist`,
            headers: { Authorization: `Bearer ${s1Token}` },
            body: { facilityId: CY_FACILITIES.exclusive.id, dayIndex: tomorrow.dayIndex, hour: '12:00', bookingDate: tomorrow.dateStr },
            failOnStatusCode: false,
          }).then((res) => {
            expect(res.status).to.eq(409);
            expect(res.body.error).to.contain('locuri disponibile');
          });

          // 2. Ocupăm slotul 12:00 cu Student 1 -> Student 1 nu poate intra pe propria coadă (409)
          cy.request({
            method: 'POST',
            url: `${API_BASE}/bookings`,
            headers: { Authorization: `Bearer ${s1Token}` },
            body: { facilityId: CY_FACILITIES.exclusive.id, dayIndex: tomorrow.dayIndex, hour: '12:00', bookingDate: tomorrow.dateStr },
          }).its('status').should('eq', 201);

          cy.request({
            method: 'POST',
            url: `${API_BASE}/waitlist`,
            headers: { Authorization: `Bearer ${s1Token}` },
            body: { facilityId: CY_FACILITIES.exclusive.id, dayIndex: tomorrow.dayIndex, hour: '12:00', bookingDate: tomorrow.dateStr },
            failOnStatusCode: false,
          }).then((res) => {
            expect(res.status).to.eq(409);
            expect(res.body.error).to.contain('rezervare activă');
          });

          // 3. Student 2 se înscrie o dată, a doua înscriere este respinsă (409)
          cy.request({
            method: 'POST',
            url: `${API_BASE}/waitlist`,
            headers: { Authorization: `Bearer ${s2Token}` },
            body: { facilityId: CY_FACILITIES.exclusive.id, dayIndex: tomorrow.dayIndex, hour: '12:00', bookingDate: tomorrow.dateStr },
          }).its('status').should('eq', 201);

          cy.request({
            method: 'POST',
            url: `${API_BASE}/waitlist`,
            headers: { Authorization: `Bearer ${s2Token}` },
            body: { facilityId: CY_FACILITIES.exclusive.id, dayIndex: tomorrow.dayIndex, hour: '12:00', bookingDate: tomorrow.dateStr },
            failOnStatusCode: false,
          }).then((res) => {
            expect(res.status).to.eq(409);
            expect(res.body.error).to.contain('deja înscris');
          });

          // 4. Waitlist pe slot cu Curs USV -> 409
          cy.request({
            method: 'POST',
            url: `${API_BASE}/academic-blocks`,
            headers: { Authorization: `Bearer ${profToken}` },
            body: {
              facilityId: CY_FACILITIES.exclusive.id,
              dayIndex: tomorrow.dayIndex,
              hour: '16:00',
              courseName: 'Curs Test Waitlist',
              startDate: tomorrow.dateStr,
              endDate: tomorrow.dateStr,
            },
          }).its('status').should('eq', 201);

          cy.request({
            method: 'POST',
            url: `${API_BASE}/waitlist`,
            headers: { Authorization: `Bearer ${s2Token}` },
            body: { facilityId: CY_FACILITIES.exclusive.id, dayIndex: tomorrow.dayIndex, hour: '16:00', bookingDate: tomorrow.dateStr },
            failOnStatusCode: false,
          }).then((res) => {
            expect(res.status).to.eq(409);
            expect(res.body.error).to.contain('blocat pentru activități didactice');
          });
        });
      });
    });
  });

  it('[DATA-BLOCK-01] Blocajul didactic suprapus (409), dată invalidă (400) și anularea automată a rezervărilor conflictuale', () => {
    const tomorrow = getTomorrowInfo();
    const today = getTodayInfo();

    // Student 1 rezervă mâine la 18:00
    cy.loginAs(CY_USERS.student1.email);
    cy.selectFacility(CY_FACILITIES.exclusive.name);
    cy.goToTomorrowWeekIfNeeded();
    cy.bookSlotCell(tomorrow.dayIndex, '18:00');
    cy.logout();

    // Profesorul creează blocaj pe același slot -> anulează automat rezervarea studentului
    cy.loginAs(CY_USERS.prof1.email);
    cy.switchTab('Recepție & Didactic');

    cy.contains('label', 'Facilitate').parent().find('select').select(CY_FACILITIES.exclusive.id);
    cy.contains('label', 'Ziua săptămânii').parent().find('select').select(String(tomorrow.dayIndex));
    cy.contains('label', 'Interval orar').parent().find('select').select('18:00');
    cy.contains('label', 'Denumire curs / grupă').parent().find('input').type('Curs Prioritar FIESC');
    cy.contains('label', 'Data început semestru').parent().find('input').type(tomorrow.dateStr);
    cy.contains('label', 'Data sfârșit semestru').parent().find('input').type(tomorrow.dateStr);
    cy.contains('button[type="submit"]', 'Blochează Slot Semestrial').click();
    cy.contains('Blocaj didactic adăugat').should('be.visible');

    // Încercare blocaj suprapus pe același slot -> 409 în UI
    cy.contains('label', 'Denumire curs / grupă').parent().find('input').type('Curs Suprapus');
    cy.contains('button[type="submit"]', 'Blochează Slot Semestrial').click();
    cy.get('[role="alert"]').should('contain.text', 'Există deja un blocaj didactic');

    // Dată sfârșit < dată început -> 400 în UI
    cy.contains('label', 'Data început semestru').parent().find('input').clear().type(tomorrow.dateStr);
    cy.contains('label', 'Data sfârșit semestru').parent().find('input').clear().type(today.dateStr);
    if (tomorrow.dateStr > today.dateStr) {
      cy.contains('button[type="submit"]', 'Blochează Slot Semestrial').click();
      cy.get('[role="alert"]').should('contain.text', 'cel puțin data de început');
    }

    cy.logout();

    // Student 1 vede rezervarea anulată de administrator și cota eliberată (0 / 2)
    cy.loginAs(CY_USERS.student1.email);
    cy.switchTab('Rezervările Mele');
    cy.contains('Anulată de administrator').should('be.visible');
    cy.contains('Cotă rezervări active').parent().should('contain.text', '0 / 2');
  });

  it('[DATA-SEC-01] Securitate JWT și izolare permisiuni între roluri și utilizatori', () => {
    const tomorrow = getTomorrowInfo();

    // 1. Cereri fără autentificare sau token falsificat -> 401
    cy.request({ method: 'GET', url: `${API_BASE}/bookings/my`, failOnStatusCode: false }).its('status').should('eq', 401);
    cy.request({
      method: 'GET',
      url: `${API_BASE}/bookings/my`,
      headers: { Authorization: 'Bearer fake.jwt.token' },
      failOnStatusCode: false,
    }).its('status').should('eq', 401);

    cy.getAuthToken(CY_USERS.student1.email).then((s1Token) => {
      cy.getAuthToken(CY_USERS.student2.email).then((s2Token) => {
        cy.getAuthToken(CY_USERS.prof2.email).then((p2Token) => {
          // Student 1 creează rezervare
          cy.request<{ id: string }>({
            method: 'POST',
            url: `${API_BASE}/bookings`,
            headers: { Authorization: `Bearer ${s1Token}` },
            body: { facilityId: CY_FACILITIES.exclusive.id, dayIndex: tomorrow.dayIndex, hour: '19:00', bookingDate: tomorrow.dateStr },
          }).then((bookRes) => {
            const bookingId = bookRes.body.id;

            // Student 2 nu poate anula rezervarea lui Student 1 -> 403
            cy.request({
              method: 'PATCH',
              url: `${API_BASE}/bookings/${bookingId}/cancel`,
              headers: { Authorization: `Bearer ${s2Token}` },
              failOnStatusCode: false,
            }).its('status').should('eq', 403);

            // Student nu poate accesa endpoint-uri de admin/prof -> 403
            cy.request({
              method: 'GET',
              url: `${API_BASE}/auth/users`,
              headers: { Authorization: `Bearer ${s1Token}` },
              failOnStatusCode: false,
            }).its('status').should('eq', 403);

            cy.request({
              method: 'GET',
              url: `${API_BASE}/bookings`,
              headers: { Authorization: `Bearer ${s1Token}` },
              failOnStatusCode: false,
            }).its('status').should('eq', 403);

            cy.request({
              method: 'POST',
              url: `${API_BASE}/bookings/check-in`,
              headers: { Authorization: `Bearer ${s1Token}` },
              body: { pinCode: '1234' },
              failOnStatusCode: false,
            }).its('status').should('eq', 403);

            cy.request({
              method: 'POST',
              url: `${API_BASE}/academic-blocks`,
              headers: { Authorization: `Bearer ${s1Token}` },
              body: {
                facilityId: CY_FACILITIES.exclusive.id,
                dayIndex: tomorrow.dayIndex,
                hour: '08:00',
                courseName: 'Hack',
                startDate: tomorrow.dateStr,
                endDate: tomorrow.dateStr,
              },
              failOnStatusCode: false,
            }).its('status').should('eq', 403);

            // Profesor nu poate valida PIN la recepție -> 403
            cy.request({
              method: 'POST',
              url: `${API_BASE}/bookings/check-in`,
              headers: { Authorization: `Bearer ${p2Token}` },
              body: { pinCode: '1234' },
              failOnStatusCode: false,
            }).its('status').should('eq', 403);
          });
        });
      });
    });
  });

  it('[BUG-7] Părăsirea listei de așteptare (DELETE /api/v1/waitlist/:id) și renumerotarea pozițiilor FIFO', () => {
    const tomorrow = getTomorrowInfo();

    cy.getAuthToken(CY_USERS.student1.email).then((s1Token) => {
      cy.getAuthToken(CY_USERS.student2.email).then((s2Token) => {
        cy.getAuthToken(CY_USERS.student3.email).then((s3Token) => {
          cy.request({
            method: 'POST',
            url: `${API_BASE}/bookings`,
            headers: { Authorization: `Bearer ${s1Token}` },
            body: { facilityId: CY_FACILITIES.exclusive.id, dayIndex: tomorrow.dayIndex, hour: '20:00', bookingDate: tomorrow.dateStr },
          }).its('status').should('eq', 201);

          cy.request<{ id: string; position: number }>({
            method: 'POST',
            url: `${API_BASE}/waitlist`,
            headers: { Authorization: `Bearer ${s2Token}` },
            body: { facilityId: CY_FACILITIES.exclusive.id, dayIndex: tomorrow.dayIndex, hour: '20:00', bookingDate: tomorrow.dateStr },
          }).then((w2) => {
            expect(w2.status).to.eq(201);
            expect(w2.body.position).to.eq(1);

            cy.request<{ id: string; position: number }>({
              method: 'POST',
              url: `${API_BASE}/waitlist`,
              headers: { Authorization: `Bearer ${s3Token}` },
              body: { facilityId: CY_FACILITIES.exclusive.id, dayIndex: tomorrow.dayIndex, hour: '20:00', bookingDate: tomorrow.dateStr },
            }).then((w3) => {
              expect(w3.status).to.eq(201);
              expect(w3.body.position).to.eq(2);

              // Student 3 nu poate șterge intrarea lui Student 2 -> 403
              cy.request({
                method: 'DELETE',
                url: `${API_BASE}/waitlist/${w2.body.id}`,
                headers: { Authorization: `Bearer ${s3Token}` },
                failOnStatusCode: false,
              }).its('status').should('eq', 403);

              // Student 2 își părăsește propria intrare -> 204
              cy.request({
                method: 'DELETE',
                url: `${API_BASE}/waitlist/${w2.body.id}`,
                headers: { Authorization: `Bearer ${s2Token}` },
              }).its('status').should('eq', 204);

              // Student 3 a avansat pe poziția #1 în DB
              cy.task('getDbVerification', {
                facilityId: CY_FACILITIES.exclusive.id,
                bookingDate: tomorrow.dateStr,
              }).then((dbRes) => {
                const result = dbRes as { waitlist: Array<{ id: string; position: number; status: string }> };
                const waiting = result.waitlist.filter((w) => w.status === 'WAITING');
                expect(waiting).to.have.length(1);
                expect(waiting[0]).to.include({ id: w3.body.id, position: 1 });
              });
            });
          });
        });
      });
    });
  });
});
