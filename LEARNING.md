# Learning guide: how CareConnect works

This guide explains the whole project for someone who is (re-)learning web development. Read it
top to bottom once, then use it as a map while you explore the code. File paths are clickable
on GitHub.

**Contents**

1. [The big picture](#1-the-big-picture)
2. [How React and Express talk to each other](#2-how-react-and-express-talk-to-each-other)
3. [How JWT login works, step by step](#3-how-jwt-login-works-step-by-step)
4. [How MongoDB and Mongoose models work](#4-how-mongodb-and-mongoose-models-work)
5. [How health-data privacy is enforced](#5-how-health-data-privacy-is-enforced)
6. [How a booking flows end to end](#6-how-a-booking-flows-end-to-end)
7. [Validation and error handling](#7-validation-and-error-handling)
8. [How the tests work](#8-how-the-tests-work)
9. [How the local database works without installing MongoDB](#9-how-the-local-database-works-without-installing-mongodb)
10. [How deployment works (Render)](#how-deployment-works-render)
11. [Exercises to deepen your understanding](#10-exercises-to-deepen-your-understanding)
12. [12 interview questions about this project, with answers](#11-12-interview-questions-about-this-project-with-answers)
13. [Glossary](#12-glossary)

---

## 1. The big picture

CareConnect is two programs that work together:

| Program                     | Folder    | Runs where                                   | Job                                                                  |
| --------------------------- | --------- | -------------------------------------------- | -------------------------------------------------------------------- |
| **Client** (front end)      | `client/` | In the user's browser                        | Draws the screens, reacts to clicks, sends requests                  |
| **Server** (back end / API) | `server/` | On a computer (yours, or a host like Render) | Checks who you are, applies the rules, reads and writes the database |

They are separate on purpose. The client can never be trusted, because anyone can open the
browser dev tools and change it. So **every rule that matters** (who may see health data, whether
a booking overlaps) lives on the server. The client only checks things too so the user gets
instant feedback.

The repo is a **monorepo with npm workspaces**: one `package.json` at the root lists `server` and
`client` as workspaces, so a single `npm install` installs both, and `npm run dev` starts both
with `concurrently`.

## 2. How React and Express talk to each other

They talk over **HTTP using JSON**, like two people exchanging letters in a fixed format.

```
Browser (React)                                   Server (Express)
────────────────                                  ────────────────
fetch('/api/bookings', {                    ──►   app.use('/api', routes)
  method: 'POST',                                 router.post('/', requireAuth, requireRole('senior'),
  headers: { Authorization: 'Bearer eyJ…',                    validate({ body: createBooking }),
             'Content-Type': 'application/json' },            controller.create)
  body: JSON.stringify({ caregiverId, date, … })
})
                                            ◄──   res.status(201).json({ booking })
const data = await res.json()
```

Follow one real request through the code:

1. **A page calls a function.** `CaregiverProfilePage.jsx` calls
   `bookingsApi.create({...})` from [`client/src/api/endpoints.js`](client/src/api/endpoints.js).
   Pages never build URLs themselves, so all URLs live in one file.
2. **The API client sends it.** [`client/src/api/client.js`](client/src/api/client.js) wraps
   `fetch`. It adds the `Authorization: Bearer <token>` header, turns the body into JSON, and if
   the response is an error it throws an `ApiError` carrying the message and per-field details.
3. **Vite forwards it (development only).** The React dev server runs on port 5173 and Express on 5000. In [`client/vite.config.js`](client/vite.config.js) a **proxy** forwards any `/api/...`
   request to `http://localhost:5000`. The browser thinks it is talking to one server, so there
   are no CORS problems in development. In production, `VITE_API_URL` points at the real API and
   the server's `cors()` setting allows the front end's origin.
4. **Express routes it.** [`server/src/app.js`](server/src/app.js) registers global middleware
   (security headers, JSON parsing) and mounts the routes. [`server/src/routes/index.js`](server/src/routes/index.js)
   sends `/api/bookings` to [`routes/bookings.js`](server/src/routes/bookings.js).
5. **Middleware runs in order.** Each middleware is a function `(req, res, next)`. It either
   rejects the request (by throwing an error) or calls `next()` to pass it on. For a booking:
   `requireAuth` → `requireRole('senior')` → `validate(...)` → the controller.
6. **The controller does the work.** [`controllers/bookingController.js`](server/src/controllers/bookingController.js)
   applies the business rules, saves to MongoDB through a Mongoose model, and answers with
   `res.status(201).json({ booking })`.
7. **React shows the result.** The page puts the answer into state with `useState`, React
   re-renders, and the user sees "Request sent!".

**State on the client.** Login state is shared with React Context
([`context/AuthContext.jsx`](client/src/context/AuthContext.jsx)), so any component can call
`useAuth()`. Data for a page is loaded with the custom hook
[`hooks/useApi.js`](client/src/hooks/useApi.js), which gives back `{ data, loading, error, reload }`.

## 3. How JWT login works, step by step

A **JWT** (JSON Web Token) is a signed note that says "this is user 123, a senior, valid until
next week". The server signs it with a secret only it knows. Anyone can _read_ a JWT, but nobody
can _change_ it without breaking the signature.

**Signing up / logging in**

1. The user submits the form. `LoginPage.jsx` calls `login({ email, password })` from `useAuth()`.
2. The client sends `POST /api/auth/login` with the email and password (over HTTPS in production).
3. [`authController.login`](server/src/controllers/authController.js) finds the user by email,
   including the normally hidden `passwordHash` (`.select('+passwordHash')`).
4. `bcrypt.compare(password, user.passwordHash)` hashes the typed password with the same salt and
   compares the results. We **never** store or decrypt passwords. bcrypt is one-way and
   deliberately slow, which makes guessing expensive.
5. If it matches, `signToken(user)` in [`middleware/auth.js`](server/src/middleware/auth.js)
   creates `jwt.sign({ sub: userId, role }, JWT_SECRET, { expiresIn: '7d' })`.
6. The server answers `{ token, user }`. If it doesn't match, it answers `401 "Incorrect email or
password"`, the same message for an unknown email so attackers can't discover accounts.
7. The client saves the token in `localStorage` and the user in React state. The app re-renders
   as "logged in".

**Every later request**

8. `api/client.js` adds `Authorization: Bearer <token>` automatically.
9. `requireAuth` on the server splits the header, runs `jwt.verify(token, JWT_SECRET)` (which
   checks both the signature and the expiry), loads the user from the database by the token's
   `sub`, and puts it on `req.user`.
10. `requireRole('senior')` checks `req.user.role`. A wrong role gives **403 Forbidden**: "I know
    who you are, but you're not allowed". A missing or bad token gives **401 Unauthorized**: "I
    don't know who you are".

**When the page reloads**, React starts empty. `AuthProvider` sees a saved token and calls
`GET /api/auth/me` to get the user back. Until that answers, `loading` is `true`, so
`ProtectedRoute` shows "Checking your login…" instead of wrongly redirecting to the login page.

**Logout** just deletes the token in the browser. JWTs are _stateless_: the server keeps no
session list, so it can't "delete" a token. That's why tokens expire. A production upgrade would
be short-lived access tokens plus refresh tokens in httpOnly cookies, or a deny-list.

> **Why localStorage?** It's simple to understand. The trade-off: if an attacker can run
> JavaScript on the page (an XSS bug), they can read it. httpOnly cookies avoid that but need
> CSRF protection. Being able to explain this trade-off is a good interview answer.

## 4. How MongoDB and Mongoose models work

**MongoDB** stores **documents** (JSON-like objects) in **collections** (like tables). Documents
in one collection don't strictly need the same shape. **Mongoose** adds that structure back: a
**schema** describes the fields, their types and their rules, and a **model** is the class you
use to query that collection.

```js
// server/src/models/Medication.js (simplified)
const medicationSchema = new mongoose.Schema(
  {
    senior: { type: ObjectId, ref: 'User', required: true, index: true }, // link to a user
    name: { type: String, required: true, trim: true },
    times: { type: [String], required: true }, // ["08:00", "20:00"]
    startDate: { type: Date, required: true },
  },
  { timestamps: true },
); // adds createdAt / updatedAt

module.exports = mongoose.model('Medication', medicationSchema); // collection "medications"
```

Using it:

```js
await Medication.create({ senior: id, name: 'Metformin', times: ['08:00'], startDate });
await Medication.find({ senior: id }).sort({ name: 1 });
await Medication.findOneAndDelete({ _id: medId, senior: id });
```

Design decisions in this project, and why:

- **One `User` collection with role sub-documents** (`user.senior`, `user.caregiver`). Login,
  reviews and reports all deal with "a user", so one collection keeps those simple.
- **References instead of embedding for things that grow:** medications, vitals and bookings are
  separate collections that point to the user with `senior: ObjectId`. Embedding thousands of
  vitals inside the user document would make it huge, and MongoDB has a 16 MB document limit.
- **`DoseLog` as its own collection.** Marking a dose adds one small document. A **unique
  compound index** `{ medication, date, time }` makes the _database itself_ refuse a duplicate.
- **`ref` + `populate()`** joins data when needed:
  `Booking.find(...).populate('caregiver', 'name city')` replaces the caregiver id with
  `{ _id, name, city }`.
- **`select: false` on `passwordHash`** means queries never return it unless asked, and a
  `toJSON` transform strips it again as a second safety net.
- **Denormalised rating:** `caregiver.ratingAverage` is stored on the user and recalculated with
  an aggregation after each review (`Review.updateCaregiverRating`). Search can then sort by
  rating cheaply. The trade-off is that it has to be kept in sync.
- **Dates for bookings are strings** (`"2026-12-08"`, `"09:00"`). A visit "on Tuesday at 9"
  means local time for both people. Storing a UTC timestamp could shift it to another day.

## 5. How health-data privacy is enforced

**The rule:** health data (medications, doses, appointments, vitals) is visible only to the
senior and to caregivers **the senior explicitly added to their care team**. Not to other
seniors, not to caregivers who merely have a booking, and not to admins.

How it's implemented, in layers:

1. **Data model.** `user.senior.careTeam` is an array of caregiver ids. It is the single source
   of truth. Only the senior can change it, through `POST /api/care-team` and
   `DELETE /api/care-team/:caregiverId` (routes protected by `requireRole('senior')`). The
   profile update endpoint explicitly keeps `careTeam` unchanged, so it can't be edited there.
2. **One gate for all health routes.** All health URLs have the shape
   `/api/health/:seniorId/...`. In [`routes/health.js`](server/src/routes/health.js),
   `router.use(requireAuth, healthAccess)` runs **before every** health route, so a new route
   can't accidentally skip the check.
3. **The gate itself:** [`middleware/healthAccess.js`](server/src/middleware/healthAccess.js):
   - you are that senior → `req.healthAccess = 'owner'`
   - you are a caregiver and your id is in that senior's `careTeam` → `'careTeam'`
   - anyone else → **403**, with the same message whether or not the senior exists (no probing)
4. **Least privilege inside the team.** `ownerOnly` middleware protects create, edit and delete.
   Care-team caregivers may view, mark doses and log vitals, which is what a helper does during
   a visit, but they can't delete the senior's records.
5. **Defence in depth in every query.** Even after the gate, controllers always filter by the
   senior: `Medication.findOneAndDelete({ _id: id, senior: seniorId })`. So a valid medication
   id from _another_ senior is simply "not found" (there's a test for exactly this).
6. **Public views hide private data.** `user.toPublic()` returns name, city, bio and caregiver
   details, but never email, emergency contact or care team.
7. **Tests prove it.** [`server/tests/healthPrivacy.test.js`](server/tests/healthPrivacy.test.js)
   checks every case above, including that revoking access takes effect immediately (because the
   check reads the database on every request, not something cached in the token).

The React side mirrors these rules (caregivers don't see "Delete" buttons, and senior-only routes
redirect), but that's only for a nicer experience. The server is what actually protects the data.

## 6. How a booking flows end to end

**Scenario:** Margaret (senior) books James (caregiver) for Monday 13:00–15:00.

1. **Find.** Margaret searches `/caregivers?city=Mississauga&service=companionship`. The filters
   are in the URL, and `useApi` calls `GET /api/caregivers?...`. The controller builds a Mongo
   filter, escapes the city text for the regex, sorts by rating or price, and paginates.
2. **View profile.** `GET /api/caregivers/:id` returns the profile, reviews and **booked slots**
   (times only, never who booked them). When Margaret picks a date, the form shows that day's
   availability and the slots already taken. That's only a hint to help her choose.
3. **Request.** She submits → `POST /api/bookings`. The server checks, in order:
   - `requireAuth`, `requireRole('senior')`: only seniors book
   - zod: valid id, a service from the list, a real date, `HH:MM` times, end after start
   - the caregiver exists and **offers that service**
   - the date is **not in the past**
   - the time fits **inside an availability block** for that weekday
   - it doesn't **overlap** another pending or accepted booking for James (touching is fine:
     11–13 and 13–15 don't overlap)
   - the caregiver's **current rate is copied** into the booking, so later price changes don't
     affect it

   Result: `201`, status **pending**.

4. **Respond.** James opens _My schedule_ (`GET /api/bookings?scope=upcoming`) and clicks
   _Accept_ → `PATCH /api/bookings/:id/status { status: 'accepted' }`. Allowed transitions are a
   table in the controller:

   | Who       | From              | To                                               |
   | --------- | ----------------- | ------------------------------------------------ |
   | caregiver | pending           | accepted, declined                               |
   | caregiver | accepted          | completed (only on or after the date), cancelled |
   | senior    | pending, accepted | cancelled                                        |

   Anything else gives 400. A user who isn't part of the booking gets 404, so booking ids can't
   be probed.

5. **Both schedules update.** The same endpoint returns the senior's bookings to Margaret and the
   caregiver's to James, with each other's name populated.
6. **Complete and review.** After the visit, James marks it _completed_. Margaret now sees _Leave
   a review_. `POST /api/reviews` checks the booking is hers and completed, and that no review
   exists yet (409 otherwise, also enforced by a unique index). Then it recalculates James's
   average rating, which feeds _Top Caregivers_ on the home page.

**The "help needed" variant:** Margaret posts a request → caregivers send proposals → she accepts
one → the server marks it accepted, declines the others, marks the request _filled_, and
**creates an accepted booking**. So it lands on both schedules automatically.

## 7. Validation and error handling

- **Validation with zod** ([`server/src/validators/`](server/src/validators)). The `validate()`
  middleware parses `req.body`, `req.query` and `req.params` against a schema. Benefits:
  type conversion (`"30"` → `30`), unknown fields are **stripped** (a user sending
  `role: 'admin'` or `ratingAverage: 5` is simply ignored), and clear per-field messages.
- **Errors bubble to one place.** Controllers just `throw ApiError.notFound('Booking not found')`.
  Express 5 automatically forwards errors from `async` functions to the **central error handler**
  ([`middleware/errorHandler.js`](server/src/middleware/errorHandler.js)), which turns them into
  `{ error: { message, details } }` with the right status code. It also translates Mongoose
  validation errors (400), invalid ids (400), duplicate keys (409) and broken JSON (400), and
  hides internal details of unexpected 500s.
- **The client shows errors next to fields.** `ApiError.fieldErrors` turns `details` into
  `{ email: 'Please enter a valid email address' }`, and `FormField` shows it linked to the input
  with `aria-describedby`.

## 8. How the tests work

### API tests: Jest + Supertest + mongodb-memory-server

- **Jest** is the test runner (`describe`, `test`, `expect`).
- **Supertest** sends real HTTP requests to the Express app _without opening a port_. That's why
  `app.js` (builds the app) is separate from `server.js` (connects and listens).
- **mongodb-memory-server** starts a real, throw-away MongoDB for each test file.
  [`tests/setup.js`](server/tests/setup.js) connects before the tests, **empties every collection
  after each test** (so tests can't affect each other), and stops the database at the end.
- **Helpers** ([`tests/helpers.js`](server/tests/helpers.js)) register users through the real API
  and return `{ user, token, auth }`, so a test reads like a story:

```js
test('a caregiver WITHOUT access cannot read the data → 403', async () => {
  const res = await api().get(`${base}/vitals`).set('Authorization', caregiver.auth);
  expect(res.status).toBe(403);
});
```

These are **integration tests**: they exercise routes, middleware, validation, controllers and
the database together, which is where most real bugs hide. There are also a few **unit tests**
for pure functions (`utils/time.js`).

### Client tests: Vitest + React Testing Library

- **Vitest** is a Jest-compatible runner built on Vite. **jsdom** simulates a browser.
- **React Testing Library** renders a component and lets you find things _the way a user does_:
  `getByRole('button', { name: /Mark as taken/ })`, `getByLabelText('Email address')`. If a button
  has no accessible name, the test can't find it, so tests double as accessibility checks.
- **user-event** simulates real typing and clicking.
- **Mocking:** `vi.mock('../../api/endpoints')` replaces the API with fake functions so component
  tests don't need a server, and we can check _what_ would have been sent.
- **Providing context:** tests wrap components in `<AuthContext.Provider value={...}>` and
  `<MemoryRouter>` to control "who is logged in" and "which URL".

### Continuous integration

On every push, GitHub Actions ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) runs
install → lint → format check → API tests → client tests → build, on **Ubuntu and Windows**. A red
build means "don't merge".

## 9. How the local database works without installing MongoDB

[`server/src/config/db.js`](server/src/config/db.js): if `MONGODB_URI` is empty,
`mongodb-memory-server` downloads the official MongoDB binary once (cached), starts it on a free
port, and gives back a connection string. With `LOCAL_DB_PERSIST=true` it stores files in
`server/.data`, so your changes survive restarts. [`server.js`](server/src/server.js) seeds demo
data if the database is empty. In production you set `MONGODB_URI` to Atlas, and none of this
runs.

## How deployment works (Render)

In development there are **two** servers: Vite on port 5173 (React, with hot reload) and Express
on 5000 (API). In production there is **one**:

1. **Build:** `npm run build` makes Vite compile all React code into plain static files in
   `client/dist` (`index.html` plus hashed `assets/index-AbC123.js`). Browsers need nothing else.
2. **Serve:** [`server/src/app.js`](server/src/app.js) mounts the API under `/api` first, then
   `express.static(client/dist)`, then a **single-page-app fallback**: any other `GET` (like
   `/dashboard`) returns `index.html`, and React Router shows the right page in the browser.
   Without that fallback, refreshing on `/dashboard` would give a 404, because no
   `dashboard.html` file exists.
3. **Same origin:** the page and the API share one URL, so `fetch('/api/...')` just works with no
   CORS configuration.
4. **Port:** hosts tell your app which port to use through the `PORT` environment variable, and
   `config/env.js` reads it.
5. **Proxy:** Render sits in front of the app as a reverse proxy. `app.set('trust proxy', 1)` makes
   `req.ip` the visitor's real IP, so the login rate limit counts each person separately.
6. **Database on a free plan:** there's no persistent disk, so the server starts an in-memory
   MongoDB and seeds the demo data on every start. A real product would set `MONGODB_URI` to a
   managed database (Atlas) instead. The code doesn't change, only an environment variable.
7. **Infrastructure as code:** [`render.yaml`](render.yaml) records the build command, start
   command, health check and environment variables in git, so the deployment is reproducible and
   reviewable like any other code. Secrets (`JWT_SECRET`) are generated by Render, never committed.

## 10. Exercises to deepen your understanding

1. Add a `pharmacy` field to medications: model → validator → controller → form → a test.
2. Add `GET /api/health/:seniorId/vitals?from=YYYY-MM-DD` filtering. Write the test first (TDD).
3. Let a senior _edit_ an appointment in the UI (the API `PUT` already exists).
4. Add a "family member" role with read-only health access. Which middleware changes?
5. Make caregivers able to see why a booking failed _before_ submitting (call the API on date change).
6. Add `axe-core` checks to the client tests.

## 11. 12 interview questions about this project, with answers

**1. Walk me through the architecture.**

> It's a React single-page app (built with Vite) talking to an Express REST API over JSON, with
> MongoDB through Mongoose. The server is layered: routes map URLs to a chain of middleware
> (authentication, role checks, the health-access gate, zod validation) and then controllers that
> hold the business rules and use Mongoose models. Errors are thrown as `ApiError` and turned
> into consistent JSON by one error handler. The client has an API layer, an auth context, custom
> hooks and pages. It's a monorepo with npm workspaces and CI on Linux and Windows.

**2. How does authentication work, and why JWT?**

> On login the server compares the password with a bcrypt hash and returns a signed JWT holding
> the user id and role, with a 7-day expiry. The client sends it as a Bearer token. Middleware
> verifies the signature and expiry, then reloads the user from the database, so deleted accounts
> lose access immediately. JWT keeps the API stateless, so it scales horizontally without shared
> session storage. The downside is that tokens can't easily be revoked before they expire. In
> production I'd add short-lived access tokens with refresh tokens in httpOnly cookies.

**3. How do you protect health data? What stops a caregiver from changing the URL?**

> All health routes are `/api/health/:seniorId/...` and share one gate middleware. It only allows
> the senior or a caregiver in that senior's `careTeam` array, which only the senior can change.
> Admins are excluded on purpose (least privilege). Destructive actions need an extra `ownerOnly`
> check. Every query is also scoped with `senior: seniorId`, so ids from another senior return
> not found. Changing the URL only changes `seniorId`, and the gate checks it on every request.
> There's a dedicated test suite for these rules, including revocation and cross-senior access.

**4. What's the difference between 401 and 403, and where do you use each?**

> 401 means "not authenticated": no token, or an expired or forged one. 403 means "authenticated
> but not allowed": for example a caregiver calling a senior-only route, or reading health data
> without a grant. I also use 404 instead of 403 for other people's bookings, so their existence
> isn't revealed.

**5. How do you prevent double bookings?**

> The booking controller loads the caregiver's pending and accepted bookings for that date and
> checks for time overlap with `start < otherEnd && otherStart < end`. Touching slots are allowed.
> It also checks the slot is inside the caregiver's availability for that weekday and that the
> date isn't in the past. There's a small race-condition window between the check and the insert.
> To close it under heavy load I'd use a MongoDB transaction or a slot-locking document with a
> unique index.

**6. Why MongoDB, and how did you model the data?**

> The domain is document-shaped (profiles with nested availability, care needs, emergency
> contact) and it's quick to iterate on. I embedded small, bounded data (profile sub-documents,
> the availability array) and used references for unbounded, growing data (medications, vitals,
> bookings, dose logs, reviews) to keep documents small and queries simple. Unique indexes
> enforce rules at the database level: one dose log per medication, date and time, one review per
> booking, one proposal per caregiver per request. I denormalised the average rating for fast
> sorting and recalculate it with an aggregation after each review.

**7. How do you validate input, and why on both client and server?**

> The server uses zod schemas in a `validate` middleware. They coerce types, strip unknown fields
> (which blocks mass-assignment like sending `role: "admin"`) and return per-field messages. The
> client repeats the simple checks, like the password rules, only for instant feedback. Client
> validation can be bypassed, so the server is the authority.

**8. How did you test this, and what are you most confident about?**

> 83 integration tests with Jest and Supertest against a real in-memory MongoDB: auth,
> permissions, the health privacy rules, validation, booking edge cases, reviews, reports. Plus
> 15 Vitest and React Testing Library tests for key components, queried by role and label the
> way users and screen readers find them. Each test starts from an empty database, so they're
> independent. CI runs everything on Ubuntu and Windows. I'm most confident about the privacy
> rules, because every allow and deny path has a test.

**9. What accessibility work did you do, and how did you verify it?**

> Seniors are the users, so: an 18px base font with A/A+/A++ text-size controls (everything uses
> rem), colour contrast of at least 4.5:1 (mostly 7:1+), 48px targets, labels on every input with
> errors linked through `aria-describedby` and `aria-invalid`, statuses shown with icon and text
> rather than colour alone, a skip link, a strong focus ring, focus moved to `<main>` and the
> title updated on route change, live regions for results and dose changes, and SVG charts with a
> text summary and a table alternative. I verified it with `eslint-plugin-jsx-a11y` in CI,
> role- and label-based tests, and keyboard-only manual testing. Next I'd add automated axe
> checks and testing with real screen-reader users.

**10. How do React components get data, and how do you avoid race conditions?**

> A custom `useApi(fetcher, deps)` hook runs the request in `useEffect` whenever the deps change,
> and exposes `data`, `loading`, `error` and `reload`. It tracks which deps an answer belongs to
> and ignores answers that arrive after the deps changed or the component unmounted, so a slow
> old search can't overwrite a newer one. Shared state like the logged-in user lives in a React
> Context.

**11. How is error handling organised?**

> Controllers throw `ApiError(status, message, details)`. Express 5 forwards rejected promises to
> a single error handler, which also maps Mongoose validation errors, cast errors, duplicate keys
> and invalid JSON to proper status codes. It always returns the same JSON shape and never leaks
> stack traces. On the client, one fetch wrapper turns errors into an `ApiError` with
> `fieldErrors`, and a 401 logs the user out globally.

**12. What would you improve next, and how would you scale it?**

> Product: real-time chat and notifications (Socket.IO), a mobile app with medication-reminder
> push notifications, caregiver verification (background and licence checks), recurring bookings
> and payments. Engineering: refresh-token auth in httpOnly cookies, transactions for booking
> creation, an audit log of who viewed health data (important for privacy laws like PHIPA in
> Ontario), Playwright end-to-end tests, and caching for caregiver search. The API is stateless,
> so it scales horizontally behind a load balancer with MongoDB Atlas handling replication.

## 12. Glossary

| Term               | Meaning                                                                                                    |
| ------------------ | ---------------------------------------------------------------------------------------------------------- |
| **API**            | The set of URLs the server answers (`GET /api/caregivers`, …)                                              |
| **REST**           | A style of API: resources (bookings) + HTTP verbs (GET read, POST create, PUT/PATCH update, DELETE remove) |
| **Middleware**     | A function that runs before the final handler and can stop or modify the request                           |
| **JWT**            | A signed token proving who you are, sent with each request                                                 |
| **bcrypt**         | A slow, salted, one-way password hashing algorithm                                                         |
| **Schema / Model** | Mongoose's description of a document's shape / the class used to query it                                  |
| **ObjectId**       | MongoDB's unique id type (24 hex characters)                                                               |
| **populate**       | Replace a referenced id with the referenced document's fields                                              |
| **Index**          | A database structure that makes lookups fast, and can enforce uniqueness                                   |
| **CORS**           | Browser rule controlling which websites may call an API                                                    |
| **Proxy (Vite)**   | The dev server forwards `/api` calls to Express so both look like one origin                               |
| **SPA**            | Single-page app: one HTML page, and React swaps the content when the URL changes                           |
| **Context**        | React's way to share values (like the logged-in user) without passing props everywhere                     |
| **Hook**           | A function starting with `use` that adds React features (state, effects) to components                     |
| **ARIA**           | HTML attributes that give screen readers extra information (`aria-live`, `aria-invalid`)                   |
| **WCAG**           | Web Content Accessibility Guidelines; level AA is the common legal and industry target                     |
| **CI**             | Continuous integration: automatic lint and tests on every push                                             |
