# Aspan · Flight booking
A student web app for comparing direct one-way and round-trip flights in Economy and Business and reserving adjacent or individual seats for 1–6 adults. The complete price is visible before simulated payment. Fictional schedules, fares and passengers only. UTC, KZT. No airline or banking integration. QR encodes a demo reference only.

## Stack
Vanilla JS SPA with fetch and CSS. Express serves client and REST routes from one origin, so no cross-origin setup is required. PostgreSQL via pg and parameterized SQL. bcryptjs implements bcrypt. JWT expires in three hours. PDFKit and QRCode generate demo tickets.

## Run locally
Node.js 22 or 24. Open the project folder in VS Code. In its terminal run

    npm ci
    npm run demo

Windows shortcut: run Start-Aspan.bat after extracting the entire archive. It runs npm ci on first use and starts the demo. Keep the terminal open.

Open http://127.0.0.1:3000. Demo runs embedded PostgreSQL (PGlite) in .local on disk. Do not commit or share this folder. Sign in again after a restart because demo JWT keys rotate. Register with a fictional email and 8+ character password. Demo admin only — admin@aspan.test / Aspan2026. Search first to see Add flight, Edit and Delete as admin. Flights with bookings are locked. Admin My trips shows all orders and active sales.

### Persistent PostgreSQL
Install PostgreSQL with command line tools. With the PostgreSQL service running, use PowerShell in the project root.

    npm ci
    createdb -U postgres aspan
    Copy-Item .env.example .env
    node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"

Fill .env locally. Set DATABASE_URL to postgresql://postgres:YOUR_URL_ENCODED_PASSWORD@localhost:5432/aspan, JWT_SECRET to the generated string, ADMIN_EMAIL and ADMIN_PASSWORD to new local credentials and PORT to 3000. Use a fresh database. Run

    npm start

Same URL. Both modes serve frontend and backend together. Startup applies server/db/schema.sql and loads seed.sql on an empty database for 91 dates including today. Set the PostgreSQL database time zone to UTC for consistent comparisons. Demo admin credentials only apply to npm run demo. Keep .env private.

## API
Method | Path | Access | Purpose
---|---|---|---
GET | /api/options | Public | Airports, airlines, fares, date
POST | /api/register | Public | Create account and sign in
POST | /api/login | Public | Issue JWT
GET | /api/flights?from=ALA&to=NQZ&date=YYYY-MM-DD | Public | Search
GET | /api/flights/:id/seats | Public | Occupied seats
POST | /api/flights | Admin | Add flight
PUT | /api/flights/:id | Admin | Replace details
DELETE | /api/flights/:id | Admin | Remove unused flight
GET, PUT | /api/profile | JWT | Read profile or change display name and optionally password
GET | /api/bookings | JWT | Own trips. Admin uses ?all=1 to view all sales
POST | /api/bookings | JWT | Simulate payment and reserve one or two flights in a transaction
DELETE | /api/bookings/:id | Owner or admin | Cancel and release seats
GET | /api/bookings/:id/pdf | Owner or admin | Download active ticket

## Test and defense
Run npm test in a second terminal with a fresh npm run demo -- --memory running. tests.js covers auth, role restrictions, CRUD, duplicate seat requests and cancellation. It refuses to run against persistent mode.

Trace client/app.js book → POST /api/bookings → server/index.js auth → server/bookings.js purchase → server/db/index.js transaction. The server recalculates fare and locks the flight row. The seats composite primary key rejects duplicate reservations. Failure rolls back all passengers together. Cancellation preserves passenger history and deletes active seat allocations.

## UI
![Search](docs/home.png)
![Seat selection](docs/seats.png)
![Payment](docs/payment.png)

Photos from images.unsplash.com — photo-1436491865332-7a61a109cc05, photo-1512453979798-5ea266f8880c, photo-1524231757912-21f4fe3a7200, photo-1519501025264-65ba15a82390.


Airline logos from https://pics.avs.io/200/80/KC.png, https://pics.avs.io/200/80/DV.png and https://pics.avs.io/200/80/FS.png. No affiliation with carriers.

## Demo walkthrough
Choose RU, EN or KZ before searching. Switching reloads the page. Pick Round trip, a cabin and two dates within the first 90 days after initial seeding. Choose flights and one seat per adult on each leg. Business is a fare with a 40 kg allowance and the same seating map. Use fictional Latin passenger names. No card entry. Each flight has an independent PDF and cancellation. Profile supports display name and password changes. Admin shows totals by airline and active and cancelled flight bookings. Manage flights opens the search with editing enabled. Server errors and PDF labels may appear in English.

For a clean test without touching .local, stop demo with Ctrl+C, run npm run demo -- --memory and run npm test in a second terminal. The tests create and cancel sample bookings. The local demo admin is public and intended only for localhost. The optional history.bundle contains the development commits. To inspect them separately run git clone history.bundle ../Aspan-history.
