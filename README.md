# MediTrack — Smart Medicine Reminder

A full-stack medicine reminder SaaS app. Add your medicines and daily reminder times, get browser notifications when a dose is due, mark doses as taken or missed, and watch your adherence improve.

The UI is a responsive React dashboard with a calm white / light-blue design. The API is Express + MongoDB, with secure cookie sessions, per-user data isolation and real scheduled push notifications.

## Features

- **Accounts** — register, sign in, sign out, update profile/timezone, change password.
- **Medicine cabinet** — add, edit, delete and filter medicines with name, dosage, type, course dates, expiry date and notes.
- **Flexible schedules** — morning / afternoon / night presets plus up to eight custom times per medicine.
- **Dose tracking** — mark doses taken, missed or reset them; undo mistakes from history.
- **Reminders** — in-app toasts while the app is open, plus Web Push notifications for closed tabs/devices.
- **Expiry warnings** — medicines expiring within seven days are highlighted on the dashboard.
- **History & stats** — filterable dose history, today's progress, weekly chart and adherence rate.
- **Timezone-aware scheduling** — doses are stored as UTC instants plus local date/time, so schedules survive travel and daylight-saving changes.
- **Production hardening** — httpOnly cookies, bcrypt password hashing, zod validation, rate limiting, Helmet CSP, ownership-scoped queries and per-user data isolation.

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, React Router, Vite 4, Tailwind CSS, Lucide icons |
| Backend | Node.js 20+, Express 4, MongoDB + Mongoose |
| Auth | JWT in an httpOnly `SameSite=Lax` cookie, bcryptjs |
| Validation | Zod schemas shared by request bodies and query strings |
| Scheduling | `node-cron` + materialised dose rows |
| Notifications | Web Push (`web-push`) + service worker, in-app polling fallback |
| Tests | Node's built-in test runner, supertest, `mongodb-memory-server` |

## Project structure

```
smart-medicine-reminder/
├── client/                 React app (Vite)
│   ├── public/             Service worker, manifest, icons
│   └── src/
│       ├── components/     Reusable UI (cards, forms, modals, charts)
│       ├── context/        Auth, toast and app contexts
│       ├── hooks/          Reminder polling
│       ├── layouts/        Auth and dashboard shells
│       ├── lib/            API client, notifications, formatting helpers
│       └── pages/          Landing, auth, dashboard, medicines, reminders, history, settings
├── server/                 Express API
│   ├── scripts/            Demo seed + VAPID key generator
│   ├── src/
│   │   ├── config/         Environment and database setup
│   │   ├── controllers/    Request handlers
│   │   ├── jobs/           Cron scheduler (push, sync, expiry)
│   │   ├── middleware/     Auth, validation, errors, rate limiting
│   │   ├── models/         User, Medicine, Dose, PushSubscription
│   │   ├── routes/         API routes
│   │   ├── services/       Schedule materialisation and push delivery
│   │   └── utils/          Timezone/date helpers, ApiError, asyncHandler
│   └── tests/              API and date-utility tests
└── package.json            npm workspaces + dev/build/test scripts
```

## Quick start

### Requirements

- Node.js 20 or newer
- MongoDB 6+ locally, or a free MongoDB Atlas cluster

### 1. Install dependencies

```bash
npm install
```

This installs both workspaces (`client` and `server`).

### 2. Configure the server

```bash
cp server/.env.example server/.env
```

Then edit `server/.env`:

- Set `MONGODB_URI` to your local MongoDB or Atlas connection string.
- Generate a strong `JWT_SECRET`:

  ```bash
  node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
  ```

- Optionally generate Web Push keys for closed-tab notifications:

  ```bash
  npm run vapid
  ```

  Paste the printed `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` into `server/.env`. Without keys the app still works; development uses temporary keys, and in-app reminders keep working.

### 3. Run both apps in development

```bash
npm run dev
```

- React app: <http://localhost:5173>
- API: <http://localhost:5000>
- The Vite dev server proxies `/api` to the API, keeping cookies same-origin.

### 4. Open in VS Code (optional)

```bash
code .
```

The project includes `.vscode/` settings:

- **Run and Debug → “Full stack: API + client”** starts the API debugger and opens Chrome against the Vite dev server.
- **Terminal → Run Task** offers `dev: start both`, `build`, `test`, `seed demo data` and `install dependencies`.
- Recommended extensions (Tailwind IntelliSense, MongoDB, Prettier, REST Client) are suggested on first open.

If `code` is not recognized, open VS Code → **File → Open Folder** and select the `smart-medicine-reminder` folder.

### 5. Optional demo data

```bash
npm run seed
```

Seeds a demo account with three medicines and a week of realistic dose history:

- **Email:** `demo@smartmedicine.app`
- **Password:** `Demo1234`

## Production build

```bash
npm run build     # builds client/dist
npm start         # serves API + built SPA on PORT (default 5000)
```

The server serves `client/dist` when `SERVE_CLIENT=true` (the default) and the build exists. All non-API routes fall back to `index.html` for client-side routing.

For a split deployment (frontend on a CDN, API elsewhere), set `SERVE_CLIENT=false`, set `CLIENT_ORIGIN` to the frontend origin (comma-separate multiple origins) and configure the frontend to call the API URL.

### Deployment notes

- Use a managed MongoDB (Atlas) or a persistent volume for MongoDB.
- Set `NODE_ENV=production`, a strong `JWT_SECRET`, and persistent VAPID keys.
- Web Push requires HTTPS (or `localhost` during development). Cookies are automatically marked `Secure` in production.
- `CLIENT_ORIGIN` must exactly match the browser origin that calls the API.
- If you deploy behind a reverse proxy, the API trusts the first proxy hop for correct protocol/host detection.

## How reminders work

1. When a medicine is created or changed, the server materialises individual dose rows for the next seven days (and backfills up to seven days after downtime).
2. Each dose stores:
   - `scheduledFor` — the exact UTC instant it is due,
   - `localDate` / `localTime` — the wall-clock values in the user's timezone.
3. A cron job runs **every minute** and sends Web Push notifications for doses becoming due, with a deduplication flag so restarts do not spam users.
4. A maintenance job runs **every ten minutes** to generate upcoming rows and mark doses **missed** two hours after their scheduled time.
5. An expiry job runs **every six hours** to warn about medicines expiring within seven days.
6. While the app is open, the client polls the due-reminders endpoint and shows in-app toasts. The service worker handles notifications when the tab is closed.

Changing the timezone rebuilds future pending doses at the same wall-clock times. Past records are preserved.

## API overview

All endpoints are under `/api`. Protected routes require the session cookie.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Health + database state |
| `POST` | `/auth/register` | Create account and start session |
| `POST` | `/auth/login` | Sign in |
| `POST` | `/auth/logout` | Clear session |
| `GET` | `/auth/me` | Current user |
| `PATCH` | `/auth/me` | Update name, timezone, notification preference |
| `POST` | `/auth/change-password` | Change password |
| `GET` | `/medicines` | List/search/filter medicines |
| `POST` | `/medicines` | Create medicine + generate doses |
| `GET` | `/medicines/:id` | Medicine details |
| `PUT` | `/medicines/:id` | Update medicine + rebuild future doses |
| `DELETE` | `/medicines/:id` | Delete medicine and its doses |
| `GET` | `/reminders/today` | Today's schedule and summary |
| `GET` | `/reminders/upcoming?hours=72` | Upcoming doses |
| `GET` | `/reminders/due?lookbackMinutes=10&aheadMinutes=1` | Doses due for alerts |
| `PATCH` | `/doses/:id/status` | Mark taken / missed / pending |
| `GET` | `/doses/history` | Filterable paginated dose history |
| `DELETE` | `/doses/:id` | Delete a dose |
| `GET` | `/dashboard/stats` | Counters, weekly chart, expiring medicines |
| `GET` | `/push/public-key` | VAPID public key |
| `POST` | `/push/subscribe` | Save a browser push subscription |
| `DELETE` | `/push/subscribe` | Remove a subscription |
| `POST` | `/push/test` | Send a test notification |
| `DELETE` | `/push/all` | Remove all of the user's subscriptions |

## Tests

```bash
npm test
```

The suite uses Node's built-in runner, supertest and an in-memory MongoDB. It covers authentication, ownership isolation, medicine CRUD and schedule generation, dose status/history, due reminders, dashboard statistics, push registration and timezone/DST utilities.

Current status: **33 passing tests**.

Client build check:

```bash
npm run build
```

## Security choices

- Passwords hashed with bcrypt; the hash is never serialised.
- JWT stored in an httpOnly, `SameSite=Lax` cookie (Secure in production).
- Every medicine/dose query is scoped to the signed-in user; other users' resources return 404.
- All request bodies and query strings are validated with Zod.
- Login/register/change-password endpoints are rate limited.
- Helmet sets CSP, HSTS (production), frame denial and `nosniff`.
- CORS is restricted to configured frontend origins for `/api` routes.
- Input is escaped/validated server-side; the client also validates for fast feedback.

## License

Private project. Medicine schedules are personal data — always follow the instructions from your doctor or pharmacist.
