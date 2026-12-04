# CareConnect – Senior Care Management Web App

[![CI](https://github.com/akahilbatth62-bit/senior-care-app/actions/workflows/ci.yml/badge.svg)](https://github.com/akahilbatth62-bit/senior-care-app/actions/workflows/ci.yml)

CareConnect is a full-stack web app that helps **seniors manage their health** (medications,
appointments, vitals) and **book trusted caregivers**, with accessibility for older adults built
in from the start.

> Portfolio project: React + Express + MongoDB, with 103 automated tests, CI on Linux and
> Windows, and a beginner-friendly [LEARNING.md](LEARNING.md) that explains how everything works.

![Senior dashboard](docs/screenshots/senior-dashboard.png)

---

## Table of contents

- [The problem it solves](#the-problem-it-solves)
- [Features](#features)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Quick start on Windows](#quick-start-on-windows)
- [Demo logins](#demo-logins)
- [Environment variables](#environment-variables)
- [Deploy for free on Render](#deploy-for-free-on-render)
- [Using MongoDB Atlas (real deployment)](#using-mongodb-atlas-real-deployment)
- [npm scripts](#npm-scripts)
- [API endpoints](#api-endpoints)
- [Testing](#testing)
- [Accessibility](#accessibility)
- [Security and privacy](#security-and-privacy)
- [Project structure](#project-structure)
- [Screenshots](#screenshots)
- [Future improvements](#future-improvements)

---

## The problem it solves

Many older adults live on their own and juggle several medications, doctor visits and health
readings. Families worry about missed doses, and finding a reliable caregiver usually means
phone calls and word of mouth. Health information also ends up scattered or over-shared.

CareConnect brings this into one simple, accessible place:

- **Seniors** see today's medications at a glance, keep their appointments and vitals in one
  place, and book caregivers who fit their week.
- **Caregivers** publish their services, rates and weekly availability, respond to bookings, and
  find "help needed" requests nearby.
- **Privacy is the default.** Health data is visible only to the senior and to the caregivers
  the senior explicitly chooses. Admins cannot see it either.

## Features

| Area                 | What you can do                                                                                                                                                                                                                                        |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Auth**             | Sign up as _I'm a Senior_ or _I'm a Caregiver_, log in and out, live password-strength checklist, protected routes, role-based access (senior / caregiver / admin)                                                                                     |
| **Profiles**         | Senior: age, city, care needs, emergency contact, bio. Caregiver: city, services (companionship, personal care, household help, medical assistance, transportation), years of experience, certifications, hourly rate, weekly availability editor, bio |
| **Medications**      | Name, dosage, times of day, start and end dates. A "Today" checklist on the dashboard with one large _Mark as taken_ button per dose (and undo)                                                                                                        |
| **Appointments**     | Doctor and clinic visits with date, time, location and notes. Upcoming and past lists                                                                                                                                                                  |
| **Vitals**           | Blood pressure, heart rate, blood sugar and weight. Accessible SVG trend charts, each with a "show as table" option                                                                                                                                    |
| **Health privacy**   | The senior manages a _care team_. Only those caregivers can view the data, mark doses and log vitals. Access can be removed at any time                                                                                                                |
| **Caregiver search** | Filter by city, service and price range. Sort by rating or price. Filters live in the URL, so a search can be bookmarked                                                                                                                               |
| **Bookings**         | Book a caregiver inside their availability (overlaps and past dates are rejected). The caregiver accepts or declines. _My schedule_ shows status for both roles. Bookings can be cancelled or completed                                                |
| **Help requests**    | Seniors post "help needed". Caregivers send proposals. When the senior accepts one, a booking is created automatically and the other proposals are declined                                                                                            |
| **Reviews**          | 1–5 stars and a comment after a completed booking (one per booking). The average rating shows on profiles, and _Top Caregivers_ appears on the home page                                                                                               |
| **Report a user**    | Reason and details form with the notice **"In an emergency, call 911."** Admins review reports on their dashboard                                                                                                                                      |
| **Seed data**        | Realistic Mississauga / Toronto / Brampton / Oakville seniors, caregivers, medications, appointments, 30 days of vitals, bookings, reviews and help requests                                                                                           |

## Tech stack

| Layer          | Tools                                                                                                                                        |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Client         | React 19, Vite, React Router 7, CSS Modules + a global design-token stylesheet, plain `fetch`                                                |
| Server         | Node.js 22+, Express 5, MongoDB with Mongoose 8, JWT (`jsonwebtoken`) + `bcryptjs`, `zod` validation, `helmet`, `cors`, `express-rate-limit` |
| Local database | `mongodb-memory-server`: starts a real MongoDB process automatically, so nothing needs installing                                            |
| Tests          | Jest + Supertest + mongodb-memory-server (API), Vitest + React Testing Library + jsdom (client)                                              |
| Quality        | ESLint 9 (flat config, `jsx-a11y`, `react-hooks`), Prettier, GitHub Actions (Ubuntu + Windows, Node 22 and 24)                               |

## Architecture

```mermaid
flowchart LR
    subgraph Browser
        UI["React app (Vite)<br/>pages · components · hooks"]
        AC["AuthContext<br/>JWT in localStorage"]
        API["api/client.js<br/>fetch + Bearer token"]
        UI --> AC --> API
    end

    subgraph Server["Express API (Node.js)"]
        R["Routes /api/..."]
        MW["Middleware<br/>requireAuth · requireRole<br/>healthAccess · validate (zod)"]
        C["Controllers<br/>business rules"]
        M["Mongoose models"]
        EH["Central error handler"]
        R --> MW --> C --> M
        C -. throws ApiError .-> EH
    end

    DB[("MongoDB<br/>Atlas in production<br/>mongodb-memory-server locally")]

    API -- "HTTP JSON<br/>(Vite proxy in dev)" --> R
    M --> DB
```

Request flow for a protected health route:

```mermaid
sequenceDiagram
    participant B as Browser
    participant A as requireAuth
    participant H as healthAccess
    participant C as Controller
    participant D as MongoDB
    B->>A: GET /api/health/:seniorId/vitals + Bearer token
    A->>A: verify JWT signature and expiry
    A->>D: load user from token "sub"
    A->>H: req.user
    H->>D: is req.user the senior, or in senior.careTeam?
    alt allowed
        H->>C: req.healthAccess = owner | careTeam
        C->>D: Vital.find({ senior: seniorId })
        C-->>B: 200 { vitals }
    else not allowed
        H-->>B: 403 Forbidden
    end
```

## Quick start on Windows

You only need **Node.js 22 or newer**. You do **not** need to install MongoDB.

1. Install Node.js LTS from <https://nodejs.org> (tick "Add to PATH").
2. Open **Command Prompt** or **PowerShell** and run:

   ```bat
   git clone https://github.com/akahilbatth62-bit/senior-care-app.git
   cd senior-care-app
   npm run setup
   npm run dev
   ```

3. Open <http://localhost:5173> and log in with a [demo login](#demo-logins).

What happens behind the scenes:

- `npm run setup` installs all packages (root, server and client, using npm workspaces) and
  creates `server/.env` and `client/.env` from the `.env.example` files.
- `npm run dev` starts the API on port **5000** and the React app on port **5173** together.
- Because `MONGODB_URI` is empty, the API starts its own local MongoDB (downloaded once by
  `mongodb-memory-server`, about 80 MB) and **loads the demo data automatically** the first time.
  Data is kept in `server/.data` between restarts.

To reset the demo data: stop the app (<kbd>Ctrl</kbd>+<kbd>C</kbd>), then run `npm run seed`, then `npm run dev`.

> **Troubleshooting:** If the first start is slow, MongoDB is still downloading. If port 5000 or
> 5173 is busy, change `PORT` in `server/.env` (and the proxy target in `client/vite.config.js`).
> On a locked-down network that blocks `fastdl.mongodb.org`, set `MONGODB_URI` to an Atlas
> database instead (see below).

macOS and Linux use exactly the same commands.

## Demo logins

All demo accounts use the password **`CareDemo123`**.

| Role      | Email                       | What to try                                                                                                                          |
| --------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Senior    | `margaret@careconnect.demo` | Dashboard → mark today's doses, vitals charts, book a caregiver, post a help request, review a completed visit, manage the care team |
| Caregiver | `priya@careconnect.demo`    | Accept or decline requests on _My schedule_, open Margaret's health pages (she shared access), find help requests                    |
| Admin     | `admin@careconnect.demo`    | Review user reports and see platform stats (no access to health data)                                                                |

More seeded users: seniors `rajinder@`, `eleanor@`, `giuseppe@`; caregivers `james@`, `fatima@`,
`luis@`, `grace@`, `tom@`, `sarah@`, `daniel@` (all `@careconnect.demo`).

## Environment variables

`server/.env` (copied from [`server/.env.example`](server/.env.example)):

| Variable            | Default                 | Purpose                                                                                                                 |
| ------------------- | ----------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `PORT`              | `5000`                  | API port                                                                                                                |
| `MONGODB_URI`       | _(empty)_               | Empty = local demo database. Set it to an Atlas connection string for real deployments                                  |
| `LOCAL_DB_PERSIST`  | `true`                  | Local mode only: keep data in `server/.data`. Set `false` for a fresh in-memory DB on every start                       |
| `LOCAL_DB_CACHE_GB` | `0.25`                  | Local mode only: MongoDB memory cache, kept small to fit a 512 MB free plan                                             |
| `JWT_SECRET`        | placeholder             | Secret used to sign login tokens. **Must** be a long random value in production (the server refuses to start otherwise) |
| `JWT_EXPIRES_IN`    | `7d`                    | How long a login lasts                                                                                                  |
| `CLIENT_ORIGIN`     | `http://localhost:5173` | Allowed CORS origin. Only needed if the front end is hosted separately (not needed on Render, which uses one origin)    |
| `NODE_ENV`          | `development`           | `production` turns on the strict secret check and trusts the host's proxy (for correct rate limiting)                   |

`client/.env` (copied from [`client/.env.example`](client/.env.example)):

| Variable       | Default   | Purpose                                                                                                                       |
| -------------- | --------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `VITE_API_URL` | _(empty)_ | Empty = call `/api` on the same origin (Vite proxy in dev, Express in production). Only set it if the API is hosted elsewhere |

`.env` files are git-ignored. Never commit real secrets.

## Deploy for free on Render

CareConnect deploys as **one free Render web service**. Express serves the API under `/api`
**and** the built React app for every other URL, so there's one URL and no CORS setup.

**How the database works on the free plan:** Render's free web services have no persistent disk
and go to sleep after about 15 minutes without visitors. So the app runs its **own in-memory
MongoDB** (mongodb-memory-server) and **loads the demo data automatically every time it
starts**. Anything you create is reset when the service restarts or wakes up. That's ideal for a
portfolio demo, because visitors always see clean demo data. To keep data permanently, add a free
MongoDB Atlas database (step 7).

Everything is configured in [`render.yaml`](render.yaml) (a Render "Blueprint"):

| Setting                                            | Value                                   | Why                                                                                                |
| -------------------------------------------------- | --------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Runtime / plan                                     | Node, **free**                          | No Docker needed for a Node app                                                                    |
| Build command                                      | `npm ci --include=dev && npm run build` | Installs everything (Vite is a dev dependency), downloads MongoDB, builds React into `client/dist` |
| Start command                                      | `node server/src/server.js`             | Starts API + front end. Uses Render's `PORT` automatically                                         |
| Health check                                       | `/api/health-check`                     | Render waits for this before sending visitors                                                      |
| `JWT_SECRET`                                       | generated by Render                     | A random secret that is never stored in git                                                        |
| `LOCAL_DB_PERSIST=false`, `LOCAL_DB_CACHE_GB=0.25` |                                         | In-memory DB with a small cache, so it fits in 512 MB RAM (about 320 MB used)                      |
| `MONGOMS_DOWNLOAD_DIR`                             | inside the project folder               | Only the project folder is kept from build time to run time on Render                              |

A CI job (**Render production smoke test**) runs these same build and start commands on every
push and checks that the site, the API and the demo logins work.

### Step by step (about 10 minutes, no credit card)

1. **Push the code to GitHub.** It's already in `akahilbatth62-bit/senior-care-app` (branch `main`).
2. **Create a Render account** at <https://render.com> → **Get Started** → **Sign up with GitHub**
   (the easiest way to connect your repositories).
3. In the Render dashboard click **New +** (top right) → **Blueprint**.
4. **Connect your repository.** If it isn't listed, click **Configure account** / _Connect
   GitHub_, give Render access to `senior-care-app`, then pick it from the list.
5. Render reads `render.yaml` and shows one service called **careconnect** (Free plan).
   Give the Blueprint any name (e.g. `careconnect`), leave branch `main`, and click
   **Deploy Blueprint** (or **Apply**).
6. **Wait for the first deploy** (about 3–6 minutes). Click the **careconnect** service → **Logs**.
   It's ready when you see:

   ```
   ✔ MongoDB connected – mode: local (in-memory)
   ✔ Empty local database – demo data loaded (see README for demo logins)
   ✔ CareConnect listening on port 10000 (API under /api)
   ```

   Your public URL is at the top of the service page, e.g. `https://careconnect-xxxx.onrender.com`.
   Open it and log in with a [demo login](#demo-logins).

7. _(Optional: keep data permanently.)_ Create a free MongoDB Atlas cluster
   ([steps below](#using-mongodb-atlas-real-deployment)). In Atlas **Network Access**, allow
   `0.0.0.0/0`, because Render's free IPs change. Then in Render: service → **Environment** →
   **Add Environment Variable** → `MONGODB_URI` = your connection string → **Save Changes**.
   The app will use Atlas instead of the in-memory DB. Load the demo data once by running
   `npm run seed` on your computer with the same `MONGODB_URI` in `server/.env`.

**Every push to `main` redeploys automatically** (`autoDeploy: true`). You can also click
**Manual Deploy → Deploy latest commit**.

### Good to know (free plan)

- **First visit after a break is slow (about 30–60 seconds).** The free service sleeps after 15
  minutes of no traffic. The next visit wakes it up, restarts the app, and reloads the demo data.
  Open the site a minute before showing it to someone.
- **Data resets** on every restart or wake-up (unless you added `MONGODB_URI`).
- **Troubleshooting:**
  - _Build fails:_ open **Events → the failed deploy → Logs** and read the first red error.
    `npm ci` errors usually mean `package-lock.json` wasn't committed.
  - _"Exited with status 1" at start:_ check the logs for `JWT_SECRET must be set…`. In that case,
    make sure the `JWT_SECRET` variable exists (Environment tab → **Generate**).
  - _Out of memory:_ make sure `LOCAL_DB_CACHE_GB=0.25` is set, or switch to Atlas (step 7).
  - _Page shows "Not Found" JSON:_ you opened a URL starting with `/api` that doesn't exist.
    Open the root URL instead.
- **Manual setup without the Blueprint:** New + → **Web Service** → pick the repo, Runtime
  **Node**, Build command and Start command as in the table above, Instance type **Free**, Health
  check path `/api/health-check`, and add the environment variables from `render.yaml`. For
  `JWT_SECRET`, click **Generate**.

## Using MongoDB Atlas (real deployment)

1. Create a free cluster at <https://www.mongodb.com/atlas>.
2. **Database Access** → add a database user with a strong password.
3. **Network Access** → allow your server's IP (or `0.0.0.0/0` while testing).
4. **Connect → Drivers** → copy the connection string and add a database name:

   ```
   MONGODB_URI=mongodb+srv://careconnect:<password>@cluster0.xxxxx.mongodb.net/careconnect?retryWrites=true&w=majority
   ```

5. Put it in `server/.env` (or your host's environment settings), set `NODE_ENV=production`,
   a strong `JWT_SECRET` and `CLIENT_ORIGIN`.
6. Optional: run `npm run seed` once to load the demo data into Atlas. **It wipes the database first.**

Hosting: see [Deploy for free on Render](#deploy-for-free-on-render). On any other Node host the
same two commands work (`npm ci --include=dev && npm run build`, then
`node server/src/server.js`). The client can also be hosted separately (Netlify or Vercel) by
setting `VITE_API_URL` and `CLIENT_ORIGIN`.

## npm scripts

Run these from the repository root:

| Command                                       | What it does                                                   |
| --------------------------------------------- | -------------------------------------------------------------- |
| `npm run setup`                               | Install everything and create `.env` files                     |
| `npm run dev`                                 | Start API + React app together (auto-reload)                   |
| `npm run seed`                                | Wipe and reload the demo data (stop `dev` first in local mode) |
| `npm test`                                    | Run all API tests, then all client tests                       |
| `npm run test:server` / `npm run test:client` | Run one side only                                              |
| `npm run lint` / `npm run lint:fix`           | ESLint (incl. accessibility rules)                             |
| `npm run format` / `npm run format:check`     | Prettier                                                       |
| `npm run build`                               | Production build of the client into `client/dist`              |
| `npm start`                                   | Start the API without auto-reload (production)                 |

## API endpoints

Base URL: `/api`. Errors always look like `{ "error": { "message": "...", "details": [{ "field", "message" }] } }`.

Auth column: 🌐 public · 🔑 any logged-in user · 👵 senior · 🧑‍⚕️ caregiver · 🛡️ admin · ❤️ the senior **or** a caregiver on their care team.

| Method        | Path                                           | Auth     | Description                                                                                            |
| ------------- | ---------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------ |
| POST          | `/auth/register`                               | 🌐       | Create an account (`role`: `senior` or `caregiver`) → `{ token, user }`                                |
| POST          | `/auth/login`                                  | 🌐       | Log in → `{ token, user }` (rate-limited)                                                              |
| GET           | `/auth/me`                                     | 🔑       | Current user                                                                                           |
| POST          | `/auth/logout`                                 | 🌐       | No-op (the client deletes its token)                                                                   |
| PUT           | `/users/me`                                    | 🔑       | Update own profile (role-specific fields)                                                              |
| GET           | `/users/:id`                                   | 🔑       | Public profile of a user                                                                               |
| GET           | `/caregivers`                                  | 🌐       | Search: `city`, `service`, `minRate`, `maxRate`, `sort=rating\|price_asc\|price_desc`, `page`, `limit` |
| GET           | `/caregivers/top`                              | 🌐       | Top-rated caregivers                                                                                   |
| GET           | `/caregivers/:id`                              | 🌐       | Profile, reviews and already-booked time slots                                                         |
| GET           | `/health/:seniorId/medications`                | ❤️       | List medications                                                                                       |
| GET           | `/health/:seniorId/medications/today?date=`    | ❤️       | Today's doses with taken status                                                                        |
| POST          | `/health/:seniorId/medications`                | 👵 owner | Add a medication                                                                                       |
| PUT / DELETE  | `/health/:seniorId/medications/:id`            | 👵 owner | Edit or delete a medication                                                                            |
| POST / DELETE | `/health/:seniorId/medications/:id/doses`      | ❤️       | Mark or unmark a dose `{ date, time }`                                                                 |
| GET           | `/health/:seniorId/appointments?upcoming=true` | ❤️       | List appointments                                                                                      |
| POST          | `/health/:seniorId/appointments`               | 👵 owner | Add an appointment                                                                                     |
| PUT / DELETE  | `/health/:seniorId/appointments/:id`           | 👵 owner | Edit or delete an appointment                                                                          |
| GET           | `/health/:seniorId/vitals`                     | ❤️       | List vitals (oldest first)                                                                             |
| POST          | `/health/:seniorId/vitals`                     | ❤️       | Log a reading                                                                                          |
| DELETE        | `/health/:seniorId/vitals/:id`                 | 👵 owner | Delete a reading                                                                                       |
| GET           | `/care-team`                                   | 👵       | My care team                                                                                           |
| POST          | `/care-team`                                   | 👵       | Grant health access `{ caregiverId }`                                                                  |
| DELETE        | `/care-team/:caregiverId`                      | 👵       | Revoke access                                                                                          |
| GET           | `/care-team/my-seniors`                        | 🧑‍⚕️       | Seniors who granted me access                                                                          |
| GET           | `/bookings?scope=upcoming\|past\|all`          | 👵 🧑‍⚕️    | My schedule                                                                                            |
| POST          | `/bookings`                                    | 👵       | Request a booking (checks service, date, availability and overlaps)                                    |
| PATCH         | `/bookings/:id/status`                         | 👵 🧑‍⚕️    | `accepted` / `declined` / `completed` (caregiver), `cancelled` (both)                                  |
| GET           | `/help-requests`                               | 👵 🧑‍⚕️    | Senior: own requests. Caregiver: open requests (`service`, `city` filters)                             |
| POST          | `/help-requests`                               | 👵       | Post a help request                                                                                    |
| GET           | `/help-requests/:id`                           | 👵 🧑‍⚕️    | Details (owner also sees all proposals)                                                                |
| PATCH         | `/help-requests/:id/close`                     | 👵       | Close a request                                                                                        |
| POST          | `/help-requests/:id/proposals`                 | 🧑‍⚕️       | Send a proposal `{ message, hourlyRate }`                                                              |
| PATCH         | `/help-requests/:id/proposals/:proposalId`     | 👵       | Accept or decline (accept creates a booking)                                                           |
| POST          | `/reviews`                                     | 👵       | Review a completed booking `{ bookingId, rating, comment }`                                            |
| GET           | `/reviews/caregiver/:id`                       | 🌐       | A caregiver's reviews                                                                                  |
| POST          | `/reports`                                     | 🔑       | Report a user `{ reportedUserId, reason, details }`                                                    |
| GET           | `/reports?status=`                             | 🛡️       | List reports                                                                                           |
| PATCH         | `/reports/:id`                                 | 🛡️       | Update report status                                                                                   |
| GET           | `/admin/stats`                                 | 🛡️       | Counts for the admin dashboard                                                                         |
| GET           | `/health-check`                                | 🌐       | Liveness check                                                                                         |

Status codes used: `200` OK, `201` created, `204` no content, `400` validation or business-rule
error, `401` not logged in or bad token, `403` logged in but not allowed, `404` not found (also
used for other people's bookings, so ids can't be probed), `409` conflict (duplicate email,
double booking, duplicate review), `429` too many login attempts, `500` unexpected error (no
stack trace sent to the browser).

## Testing

```bash
npm test               # everything (103 tests)
npm run test:server    # 88 API tests – Jest + Supertest
npm run test:client    # 15 component tests – Vitest + React Testing Library
```

**API tests** (`server/tests/`) send real HTTP requests to the Express app with Supertest. Each
test file starts its own throw-away MongoDB with **mongodb-memory-server**, and every collection
is emptied after each test, so tests are independent and never touch your demo data. They cover:

- **Auth:** registration, the password rules, duplicate emails, admin sign-up blocked, login,
  the same error for a wrong password and an unknown email, forged and expired tokens.
- **Health-data privacy (the most important suite):** the owner can read; other seniors,
  non-granted caregivers, caregivers with only a booking, and admins all get 403; granted
  caregivers can read and log, but not create or delete; revoking takes effect immediately; no
  cross-senior leaks.
- **Validation and edge cases:** bad dates and times, end before start, impossible vitals,
  malformed ids, regex characters in search, malformed JSON.
- **Bookings:** availability windows, overlap (409) vs adjacent slots, the role-based status
  transitions, completing only on or after the date.
- **Help requests, reviews, reports, search, profiles**, and a seed-script smoke test.
- **Production serving:** `index.html` at `/`, the single-page-app fallback for React routes,
  long-term caching for hashed assets, and unknown `/api` routes still returning JSON 404.

**Client tests** (`client/src/**/__tests__`) render components in jsdom and interact with them the
way a user would (by label and role), which also checks accessibility: the password checklist,
`FormField` ARIA wiring, `ProtectedRoute` redirects, the medication checklist (mocked API,
announcements, errors) and sign-up form validation.

> **Note on mongodb-memory-server:** it downloads a MongoDB binary from `fastdl.mongodb.org` the
> first time. In the restricted cloud sandbox this project was built in, that host was blocked at
> first. It was solved by allowing that single host in the sandbox's network settings, rather
> than swapping in a fake database, so the tests still run against a real MongoDB engine. If your
> network blocks the download, point `MONGOMS_SYSTEM_BINARY` at an installed `mongod`, or set the
> download mirror with `MONGOMS_DOWNLOAD_MIRROR`.

CI ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) runs lint, format check, both test
suites and the production build on **Ubuntu and Windows** with Node 22 and 24, plus a **Render
production smoke test** (the exact build and start commands from `render.yaml`), on every push.

## Accessibility

The target users are seniors, so accessibility was a design requirement, with **WCAG 2.1 AA** as
the goal.

| Need                  | Decision                                                                                                                                                                                                                       |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Readable text**     | 18px base font (larger than the usual 16px), line-height 1.6, a highly legible system font stack. All sizes use `rem`, so browser zoom and the built-in **A / A+ / A++** text-size buttons (saved per device) scale everything |
| **High contrast**     | Every text colour pair is at least 4.5:1, and most are 7:1 or higher (e.g. primary `#0b4f8a` on white is 8.6:1). Input borders meet the 3:1 non-text contrast rule                                                             |
| **Big click targets** | Buttons, links in navigation, checkboxes and star ratings are at least 48×48px. Caregiver cards are clickable as a whole (stretched link)                                                                                      |
| **Not colour alone**  | Statuses use icon + word (⏳ Pending, ✔ Accepted). Chart lines differ by dash pattern and marker shape. Errors have an icon and text                                                                                           |
| **Keyboard**          | Everything works with Tab, Enter and Space. "Skip to main content" link. A thick yellow and navy focus ring that is never removed. Star ratings are real radio buttons, so arrow keys work                                     |
| **Screen readers**    | Semantic landmarks (`header`, `nav`, `main`, `footer`), one `h1` per page, labelled sections. Every input has a visible `<label>`. Hints and errors are linked with `aria-describedby`, and invalid fields get `aria-invalid`  |
| **Announcements**     | Errors use `role="alert"`, success messages and loading use `role="status"`, search result counts and dose changes go to `aria-live` regions. On route change, focus moves to `<main>` and the page `<title>` updates          |
| **Charts**            | SVG charts have `role="img"` with a text summary (latest, lowest and highest values) and a "Show as table" option with the exact numbers                                                                                       |
| **Plain language**    | "Top number (systolic)", "Mark as taken", friendly dates ("Tuesday, December 8, 2026") and 12-hour times. Confirmation before deleting. Forms say what's required and give examples                                            |
| **Motion**            | Respects `prefers-reduced-motion`                                                                                                                                                                                              |
| **Responsive**        | Works from phone to desktop. On small screens the navigation collapses behind a large "Menu" button with `aria-expanded`                                                                                                       |
| **Tooling**           | `eslint-plugin-jsx-a11y` runs in CI. Component tests query by role and label, so inaccessible markup makes tests fail                                                                                                          |

Known gaps: no formal audit with real assistive-technology users yet, and no dark mode.

## Security and privacy

- Passwords are hashed with **bcrypt** and never returned (`select: false` + a JSON transform).
- **JWT** with an expiry. The server reloads the user on every request, so deleted accounts lose access.
- **Role checks on the server** for every route. The React route guards only improve the user experience.
- **Health data** is behind `healthAccess` middleware (owner or explicit care-team grant), and every
  query is also filtered by `senior: seniorId`. Admins are deliberately excluded.
- **Validation** with zod: unknown fields are stripped (users can't set their own `role` or rating).
- `helmet` security headers, CORS restricted to the client origin, a 100 kB body limit, rate-limited
  login and register, and regex input escaped in search.
- Same error message for "wrong password" and "no such email", so emails can't be enumerated.
- `.env` is git-ignored. The server refuses to start in production with a weak `JWT_SECRET`.

## Project structure

```
senior-care-app/
├── package.json            # npm workspaces + "setup", "dev", "test", "lint", "seed"
├── render.yaml             # free Render deployment (one web service)
├── scripts/setup.js        # creates .env files (works on Windows)
├── .github/workflows/ci.yml
├── server/
│   ├── src/
│   │   ├── app.js          # builds the Express app (API + serves client/dist in production)
│   │   ├── server.js       # connects DB, auto-seeds in local mode, listens
│   │   ├── config/         # env, db (Atlas or local fallback), constants
│   │   ├── models/         # User, Medication, DoseLog, Appointment, Vital, Booking,
│   │   │                   # HelpRequest, Proposal, Review, Report
│   │   ├── middleware/     # auth, healthAccess, validate, errorHandler
│   │   ├── validators/     # zod schemas
│   │   ├── controllers/    # business logic
│   │   ├── routes/         # URL → middleware → controller
│   │   ├── utils/          # ApiError, time helpers
│   │   └── seed/           # demo data + `npm run seed`
│   └── tests/              # Jest + Supertest
└── client/
    └── src/
        ├── api/            # fetch wrapper + endpoint functions
        ├── context/        # AuthContext
        ├── hooks/          # useAuth, useApi, useSeniorContext, useDocumentTitle
        ├── components/     # Layout, FormField, LineChart, TodayMedications, …
        ├── pages/          # one file per screen
        ├── styles/         # global design tokens
        └── utils/          # formatting, password rules
```

## Screenshots

| Home                               | Caregiver search                                 |
| ---------------------------------- | ------------------------------------------------ |
| ![Home](docs/screenshots/home.png) | ![Search](docs/screenshots/caregiver-search.png) |

| Vitals trends                          | Caregiver schedule                                   | Mobile                                 |
| -------------------------------------- | ---------------------------------------------------- | -------------------------------------- |
| ![Vitals](docs/screenshots/vitals.png) | ![Schedule](docs/screenshots/caregiver-schedule.png) | ![Mobile](docs/screenshots/mobile.png) |

_(Placeholder for more: add your own screenshots to `docs/screenshots/`.)_

## Future improvements

- **Real-time chat** between seniors, families and caregivers (Socket.IO), plus notifications.
- **Mobile app** (React Native / Expo) with medication reminder push notifications.
- **Profile verification:** police background checks, PSW and RPN licence checks, ID verification badges.
- Family-member accounts (read-only access for adult children), with the same grant model.
- Payments (Stripe), invoices and tips.
- Recurring bookings ("every Tuesday 9–11"), calendar export (iCal).
- Refresh tokens in httpOnly cookies, account lockout, two-factor authentication, audit log for health-data access.
- End-to-end tests (Playwright) and automated axe accessibility checks in CI.
- French translation (Ontario is bilingual) and dark / high-contrast themes.

## License

MIT, free to use for learning.
