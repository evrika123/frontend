import { API_BASE, CY_USERS, DEMO_PASSWORD, getTomorrowInfo } from '../support/testConstants';

interface CustomScenarioConfig {
  studentEmail: string;
  facilityName: string;
  hour: string;
  pauseForManualControl: boolean;
}

type LoginCase =
  | { label: string; email: string; expected: 'native' }
  | { label: string; email: string; expected: 'client' }
  | { label: string; email: string; expected: 'api-error'; status: 403 | 404 }
  | { label: string; email: string; expected: 'api-ok' };

const LOGIN_TEST_CASES: LoginCase[] = [
  // Validări HTML5 native pe <input type="email" required>
  { label: '1. Câmp gol', email: '', expected: 'native' },
  { label: '2. Doar spații', email: '   ', expected: 'native' },
  { label: '3. Fără @', email: 'faraarondstudent.usv.ro', expected: 'native' },
  { label: '4. Fără @ și fără punct', email: 'farapunct', expected: 'native' },
  { label: '5. Lipsește domeniul după @', email: 'student@', expected: 'native' },
  { label: '6. Lipsește numele înainte de @', email: '@student.usv.ro', expected: 'native' },
  { label: '7. Dublu @@', email: 'a@@student.usv.ro', expected: 'native' },
  { label: '9. Punct imediat după @', email: 'student@.student.usv.ro', expected: 'native' },
  { label: '10. Două puncte consecutive în domeniu', email: 'student@student..usv.ro', expected: 'native' },

  // Validări client din AuthBar.tsx (trec de HTML5, respinse de regex-ul USV)
  { label: '11. Domeniu extern (gmail.com)', email: 'student@gmail.com', expected: 'client' },
  { label: '12. Fără .ro (student.usv)', email: 'student@student.usv', expected: 'client' },
  { label: '13. Fără .ro (usv)', email: 'student@usv', expected: 'client' },
  { label: '14. Cratimă în loc de punct', email: 'student@student-usv.ro', expected: 'client' },
  { label: '15. Fără punct între usv și ro', email: 'student@usvro', expected: 'client' },
  { label: '16. Subdomeniu fals', email: 'student@fake.student.usv.ro', expected: 'client' },
  { label: '17. Domeniu spoofed', email: 'student@student.usv.ro.evil.com', expected: 'client' },
  { label: '18. Lipsește .usv din domeniu', email: 'student@student.ro', expected: 'client' },

  // Trec de regex-ul client și ajung în Backend API (/api/v1/auth/login)
  // În Chromium/Edge, <input type="email"> elimină automat spațiile din valoare înainte de validare
  { label: '8. Spațiu în interior (Edge elimină spațiul → 404 API)', email: 'nume prenume@student.usv.ro', expected: 'api-error', status: 404 },
  { label: '19. Fără punct înainte de @ (inexistent)', email: 'farapunct@student.usv.ro', expected: 'api-error', status: 404 },
  { label: '20. Staff inexistent (@usv.ro)', email: 'nu.exista@usv.ro', expected: 'api-error', status: 404 },
  { label: '21. Student pe domeniu @usv.ro (inexistent)', email: 'cy.student1@usv.ro', expected: 'api-error', status: 404 },

  // Caz valid (normalizat cu majuscule și spații la capete)
  { label: '22. Valid (majuscule + spații)', email: `  ${CY_USERS.student1.email.toUpperCase()}  `, expected: 'api-ok' },
];

describe('Playground & Test Personalizabil (Mod Interactiv / Custom Data)', () => {
  before(() => {
    cy.task('resetCypressFixtures');
  });

  it('Testează secvențial 22 de forme de e-mail pe același câmp de autentificare', () => {
    cy.visit('/');

    cy.wrap(LOGIN_TEST_CASES).each((testCase: LoginCase, index: number) => {
      cy.log(`Caz login: ${testCase.label}`);
      cy.get('input[type="email"]').clear();
      cy.get('input[type="password"]').clear().type(DEMO_PASSWORD);

      if (testCase.email !== '') {
        cy.get('input[type="email"]').type(testCase.email, { delay: 30 });
      }

      if (testCase.expected === 'native') {
        cy.contains('button[type="submit"]', 'Conectare').click();
        cy.get('input[type="email"]').should(($input) => {
          const el = $input[0] as HTMLInputElement;
          expect(el.checkValidity(), testCase.label).to.eq(false);
        });
      } else if (testCase.expected === 'client') {
        cy.contains('button[type="submit"]', 'Conectare').click();
        cy.get('[role="alert"]')
          .should('be.visible')
          .and('contain.text', 'Acces permis doar cu adresă instituțională @student.usv.ro sau @usv.ro.');
      } else if (testCase.expected === 'api-error') {
        const alias = `playgroundLogin_${index}`;
        cy.intercept('POST', `${API_BASE}/auth/login`).as(alias);
        cy.contains('button[type="submit"]', 'Conectare').click();
        cy.wait(`@${alias}`).its('response.statusCode').should('eq', testCase.status);
        cy.get('[role="alert"]').should('be.visible');
      } else {
        const alias = `playgroundLogin_${index}`;
        cy.intercept('POST', `${API_BASE}/auth/login`).as(alias);
        cy.contains('button[type="submit"]', 'Conectare').click();
        cy.wait(`@${alias}`).its('response.statusCode').should('eq', 200);
        cy.contains('button', 'Ieșire').should('be.visible');
        cy.logout();
      }

      cy.wait(300);
    });
  });

  it('Rulează scenariul definit în cypress/fixtures/custom-scenario.json (cu opțiune de pauză pentru control manual)', () => {
    cy.fixture<CustomScenarioConfig>('custom-scenario.json').then((scenario) => {
      const tomorrow = getTomorrowInfo();

      cy.visit('/');
      cy.loginAs(scenario.studentEmail);
      cy.selectFacility(scenario.facilityName);
      cy.goToTomorrowWeekIfNeeded();

      // Dacă rulezi în Chrome/Edge (ex. --browser edge) și setezi "pauseForManualControl": true în custom-scenario.json,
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
