# Testing

## Stack

- **Vitest** — modern ESM-native test runner (Jest-compatible API, zero-config ESM)
- **Supertest** — drives the Express app over real HTTP semantics without opening a port
- **mongodb-memory-server** — spins up a throwaway in-memory MongoDB per test file, so
  tests need no local database and never touch development data

## Running

```bash
cd server
npm test               # full suite
npm run test:watch     # watch mode while developing
npm run test:coverage  # coverage table
```

Tests run with `NODE_ENV=test`, which disables rate limiting and request logging and
drops the bcrypt cost (pure-JS bcrypt is slow; nothing in the suite depends on it).
Every test file runs in its own worker with its own in-memory MongoDB and wipes all
collections between cases.

## Structure

```
server/tests/
├── setup/db.js       ← in-memory MongoDB lifecycle + per-test collection reset
├── helpers.js        ← registerLogin() user factory, award factory, auth header helper
├── auth.test.js      ← registration, login, validation, session hydration
├── awards.test.js    ← public listing, search, age-group filter, admin create/update
├── nominations.test.js← every business rule, happy paths, /me listing
└── admin.test.js     ← dashboard stats, status transitions, users, RBAC negatives
```

## What is covered (34 tests)

### Authentication (`auth.test.js`)

- register → 201, returns a user (without password) and a working token
- duplicate email → 409 `EMAIL_IN_USE`
- weak password / mismatched confirm → 422 with field errors
- login with valid credentials → 200 + token
- login with wrong password → 401 with an identical message to unknown email
- `GET /auth/me` with the token returns the session user
- `GET /auth/me` without a token → 401

### Awards (`awards.test.js`)

- public listing returns only active awards
- `search` filters by title fragment (case-insensitive)
- `ageGroup` filter excludes categories that don’t serve that group
- admin create → 201, appears in the public listing
- create with an invalid age group → 422
- PATCH update of description and eligibility → 200
- PATCH deactivation removes the award from the public listing but keeps it in admin list
- unauthenticated PATCH → 401; non-admin PATCH → 403

### Nominations (`nominations.test.js`)

- valid submission → 201 with a unique `OCAI-26-XXXXXX` nomination ID
- the ID is genuinely unique across submissions (format + non-repetition)
- **duplicate prevention**: same user + same award twice → 409 `DUPLICATE_NOMINATION`
- **two-category limit**: third distinct category → 409 `NOMINATION_LIMIT_REACHED`
- **guardian rule**: age group `8-17` without guardian fields → 422 `GUARDIAN_REQUIRED`;
  with guardian fields → 201
- guardian fields on an adult age group are rejected/stripped
- inactive award cannot be nominated → 400
- bio too short → 422
- `GET /nominations/me` returns the user’s submissions only (isolation check)
- unauthenticated submission → 401

### Admin console (`admin.test.js`)

- dashboard counts match seeded + created state (users, total, pending, accepted, rejected)
- admin listing paginates (`meta.page/total/pages`) and filters by status and search
- detail endpoint returns full nominee + guardian data
- accept with remarks → status `accepted`, `reviewedBy` set, remarks stored
- reject with remarks → `rejected`
- missing remarks → 422; deciding an already-final nomination → 400
- users listing returns registered users with nomination counts
- user detail includes that user’s nominations
- non-admin on any admin route → 403; no token → 401

## Conventions

- One file per feature area; each file is independent (own reset DB state).
- Helpers centralise the “register a user, get a token” dance so tests read as specs.
- Assertions target **status codes, error codes and envelope shape** (`success`,
  `error.code`, `fieldErrors`) — the API contract, not incidental field ordering.

## Manual verification

Beyond the automated suite, two tools cover the complete evaluation walkthrough:

- **Live smoke script** — `node scripts/smoke.mjs` (API running + database seeded): 24
  end-to-end checks through register → browse → nominate → business-rule rejections →
  admin review → dashboard.
- **Postman collection** (`postman/`) — login tokens are captured into collection
  variables automatically, so the whole flow replays with one click per request.
