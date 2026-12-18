import { API_BASE, CY_USERS, DEMO_PASSWORD, REAL_ACCOUNTS } from '../support/testConstants';

describe('Autentificare Instituțională USV (Testiny TC-59 – TC-64 + Validări Date)', () => {
  beforeEach(() => {
    cy.task('resetCypressFixtures');
    cy.visit('/');
  });

  it('[TC-59] Autentificare cu e-mail instituțional – student', () => {
    cy.get('input[type="email"]').type(CY_USERS.student1.email);
    cy.get('input[type="email"]').should('have.value', CY_USERS.student1.email);
    cy.get('input[type="password"]').type(DEMO_PASSWORD);
    cy.contains('button[type="submit"]', 'Conectare').click();

    cy.contains(CY_USERS.student1.fullName).should('be.visible');
    cy.contains('STUDENT').should('be.visible');
    cy.get('[role="alert"]').should('not.exist');
    cy.get('header nav').contains('button', 'Rezervările Mele').should('be.visible');
    cy.get('header nav').contains('button', 'Facilități').should('not.exist');
  });

  it('[TC-60] Autentificare cu e-mail instituțional – profesor', () => {
    cy.get('input[type="email"]').type(REAL_ACCOUNTS.professor.email);
    cy.get('input[type="email"]').should('have.value', REAL_ACCOUNTS.professor.email);
    cy.get('input[type="password"]').type(DEMO_PASSWORD);
    cy.contains('button[type="submit"]', 'Conectare').click();

    cy.contains(REAL_ACCOUNTS.professor.fullName).should('be.visible');
    cy.contains('PROFESSOR').should('be.visible');
    cy.get('[role="alert"]').should('not.exist');
    cy.get('header nav').contains('button', 'Recepție & Didactic').should('be.visible');
    cy.get('header nav').contains('button', 'Facilități').should('not.exist');
  });

  it('[TC-61] Autentificare cu e-mail instituțional – admin', () => {
    cy.get('input[type="email"]').type(REAL_ACCOUNTS.admin.email);
    cy.get('input[type="email"]').should('have.value', REAL_ACCOUNTS.admin.email);
    cy.get('input[type="password"]').type(DEMO_PASSWORD);
    cy.contains('button[type="submit"]', 'Conectare').click();

    cy.contains(REAL_ACCOUNTS.admin.fullName).should('be.visible');
    cy.contains('ADMIN').should('be.visible');
    cy.get('[role="alert"]').should('not.exist');
    cy.get('header nav').contains('button', 'Recepție & Didactic').should('be.visible');
    cy.get('header nav').contains('button', 'Facilități').should('be.visible');

    // Testare deconectare completă
    cy.logout();
    cy.get('header nav').contains('button', 'Rezervările Mele').should('not.exist');
  });

  it('[TC-62] Validare e-mail instituțional – student (gol, fără @, domeniu greșit, inexistent)', () => {
    // 1. Câmp gol
    cy.contains('button[type="submit"]', 'Conectare').click();
    cy.get('input[type="email"]:invalid').should('exist');
    cy.contains('button', 'Ieșire').should('not.exist');

    // 2. Format invalid fără @
    cy.get('input[type="email"]').type('prenume.nume.student.usv.ro');
    cy.contains('button[type="submit"]', 'Conectare').click();
    cy.get('input[type="email"]:invalid').should('exist');
    cy.contains('button', 'Ieșire').should('not.exist');

    // 3. Domeniu neinstituțional @gmail.com
    cy.get('input[type="email"]').clear().type('prenume.nume@gmail.com');
    cy.get('input[type="password"]').clear().type(DEMO_PASSWORD);
    cy.contains('button[type="submit"]', 'Conectare').click();
    cy.get('[role="alert"]')
      .should('be.visible')
      .and('contain.text', '@student.usv.ro sau @usv.ro');
    cy.contains('button', 'Ieșire').should('not.exist');

    // 4. Student inexistent pe domeniu valid
    cy.intercept('POST', `${API_BASE}/auth/login`).as('login404');
    cy.get('input[type="email"]').clear().type('student.inexistent@student.usv.ro');
    cy.contains('button[type="submit"]', 'Conectare').click();
    cy.wait('@login404').its('response.statusCode').should('eq', 404);
    cy.get('[role="alert"]').should('contain.text', 'Utilizatorul nu a fost găsit.');
  });

  it('[TC-63] Validare e-mail instituțional – profesor', () => {
    // 1. Gol
    cy.contains('button[type="submit"]', 'Conectare').click();
    cy.get('input[type="email"]:invalid').should('exist');

    // 2. Fără @
    cy.get('input[type="email"]').type('prenume.nume.usv.ro');
    cy.contains('button[type="submit"]', 'Conectare').click();
    cy.get('input[type="email"]:invalid').should('exist');

    // 3. @gmail.com
    cy.get('input[type="email"]').clear().type('prenume.nume@gmail.com');
    cy.get('input[type="password"]').clear().type(DEMO_PASSWORD);
    cy.contains('button[type="submit"]', 'Conectare').click();
    cy.get('[role="alert"]').should('contain.text', '@student.usv.ro sau @usv.ro');
  });

  it('[TC-64] Validare e-mail instituțional – admin', () => {
    // 1. Gol
    cy.contains('button[type="submit"]', 'Conectare').click();
    cy.get('input[type="email"]:invalid').should('exist');

    // 2. Fără @
    cy.get('input[type="email"]').type('admin.complex.usv.ro');
    cy.contains('button[type="submit"]', 'Conectare').click();
    cy.get('input[type="email"]:invalid').should('exist');

    // 3. @gmail.com
    cy.get('input[type="email"]').clear().type('admin.complex@gmail.com');
    cy.get('input[type="password"]').clear().type(DEMO_PASSWORD);
    cy.contains('button[type="submit"]', 'Conectare').click();
    cy.get('[role="alert"]').should('contain.text', '@student.usv.ro sau @usv.ro');
  });

  it('[DATA-AUTH-01] Normalizare e-mail cu spații și majuscule la autentificare', () => {
    cy.intercept('POST', `${API_BASE}/auth/login`).as('normalizedLogin');
    cy.get('input[type="email"]').type(`  ${CY_USERS.student1.email.toUpperCase()}  `);
    cy.get('input[type="password"]').type(DEMO_PASSWORD);
    cy.contains('button[type="submit"]', 'Conectare').click();

    cy.wait('@normalizedLogin').its('response.statusCode').should('eq', 200);
    cy.contains(CY_USERS.student1.fullName).should('be.visible');
    cy.contains(CY_USERS.student1.email).should('be.visible');
  });

  it('[DATA-AUTH-02] Respingere autentificare pentru cont suspendat temporar (403)', () => {
    cy.task('suspendUserForTest', { userId: CY_USERS.student1.id, days: 14 });
    cy.intercept('POST', `${API_BASE}/auth/login`).as('suspendedLogin');

    cy.get('input[type="email"]').type(CY_USERS.student1.email);
    cy.get('input[type="password"]').type(DEMO_PASSWORD);
    cy.contains('button[type="submit"]', 'Conectare').click();

    cy.wait('@suspendedLogin').its('response.statusCode').should('eq', 403);
    cy.get('[role="alert"]').should('contain.text', 'Cont suspendat temporar');
    cy.contains('button', 'Ieșire').should('not.exist');
  });

  it('[DATA-AUTH-03] Respingere subdomenii sau domenii spoofed neinstituționale', () => {
    const invalidEmails = [
      'fake@fake.student.usv.ro',
      'spoof@usv.ro.evil.com',
      'user@yahoo.com',
    ];

    cy.get('input[type="password"]').clear().type(DEMO_PASSWORD);
    for (const badEmail of invalidEmails) {
      cy.get('input[type="email"]').clear().type(badEmail);
      cy.contains('button[type="submit"]', 'Conectare').click();
      cy.get('[role="alert"]').should('contain.text', '@student.usv.ro sau @usv.ro');
      cy.contains('button', 'Ieșire').should('not.exist');
    }
  });

  it('[KAN-16] Respingere autentificare cu parolă greșită (401) sau lipsă (400)', () => {
    cy.intercept('POST', `${API_BASE}/auth/login`).as('wrongPassLogin');
    cy.get('input[type="email"]').type(CY_USERS.student1.email);
    cy.get('input[type="password"]').type('parola-gresita');
    cy.contains('button[type="submit"]', 'Conectare').click();

    cy.wait('@wrongPassLogin').its('response.statusCode').should('eq', 401);
    cy.get('[role="alert"]').should('contain.text', 'Parolă incorectă.');
    cy.contains('button', 'Ieșire').should('not.exist');

    cy.request({
      method: 'POST',
      url: `${API_BASE}/auth/login`,
      body: { email: CY_USERS.student1.email },
      failOnStatusCode: false,
    }).its('status').should('eq', 400);
  });

  it('[KAN-17] Persistența sesiunii după reîncărcarea paginii și ștergere la logout', () => {
    cy.loginAs(CY_USERS.student1.email);
    cy.reload();
    cy.contains(CY_USERS.student1.fullName).should('be.visible');
    cy.contains('button', 'Ieșire').should('be.visible');

    cy.logout();
    cy.reload();
    cy.get('input[type="email"]').should('be.visible');
    cy.contains('button', 'Ieșire').should('not.exist');
  });
});
