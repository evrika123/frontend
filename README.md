# Campus Sports Booking – USV (Frontend)

Interfața web React + TypeScript + Vite + Tailwind CSS pentru rezervarea și administrarea bazelor sportive ale Universității „Ștefan cel Mare” din Suceava.

## Cerințe preliminare

- **Node.js** `>= 18` și `npm`
- **Structură de foldere alăturate** (obligatorie pentru testele E2E Cypress, deoarece `cypress.config.ts` importă `dotenv` și `@prisma/client` din `../backend/node_modules`):
  ```text
  proiect/
  ├── backend/
  └── frontend/
  ```
- Backend-ul instalat și configurat cu `backend/.env` valid (vezi `backend/README.md`).

## Instalare și rulare

```bash
npm install
npm run dev
```

Aplicația pornește implicit la `http://localhost:5173`.

### Variabile de mediu (opțional)

Creează un fișier `.env` în rădăcina `frontend/` doar dacă backend-ul rulează pe alt URL decât cel implicit:

```env
VITE_API_BASE_URL=http://localhost:5000/api/v1
```

## Autentificare demo

Autentificarea folosește adrese instituționale `@student.usv.ro` sau `@usv.ro` și parolă verificată prin `bcryptjs` pe backend. Pentru conturile din scripturile de seed demo (`prisma/seed_prod.sql`, `prisma/seed_simulation.sql`), parola implicită este `test123`.

## Scripturi disponibile

| Comandă | Descriere |
| --- | --- |
| `npm run dev` | Pornește serverul local Vite cu HMR (`http://localhost:5173`). |
| `npm run build` | Verificare TypeScript (`tsc -b`) și build de producție în `dist/`. |
| `npm run lint` | Rulează ESLint pe fișierele TypeScript/TSX. |
| `npm run preview` | Previzualizează build-ul din `dist/`. |
| `npm run cy:run` | Rulează headless toată suita E2E Cypress și generează raportul HTML. |
| `npm run cy:open` | Deschide interfața interactivă Cypress. |
| `npm run cy:chrome` | Deschide Cypress în Chrome (mod E2E). |
| `npm run cy:run:chrome` | Rulează suita Cypress headed în Chrome. |

## Teste E2E (Cypress)

> **Important:** `scripts/run-cypress.mjs` **nu** pornește automat serverele. Înainte de a rula `npm run cy:run`, pornește separat backend-ul (`http://localhost:5000`) și frontend-ul (`http://localhost:5173`).

După rulare, raportul HTML (`cypress-mochawesome-reporter`, cu grafice și screenshot-uri la eșec) este generat la:

```text
cypress/reports/html/index.html
```
