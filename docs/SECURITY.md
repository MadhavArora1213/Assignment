# Security

## Threat model and mitigations

| Threat | Mitigation |
| --- | --- |
| Password database theft | bcrypt hashes (12 rounds); passwords never selected in queries or serialised to JSON |
| Token theft / replay | JWT expiry (`JWT_EXPIRES_IN`, default 2h); secrets only in environment variables |
| Privilege escalation | `role` embedded in the signed token, re-verified against the DB on every request — the client cannot forge it |
| Brute-force login | strict rate limit on `/auth/*` (20 requests / 15 min / IP) |
| Credential stuffing / enumeration | identical 401 message for unknown email and wrong password |
| Operator (NoSQL) injection | a dedicated sanitizer strips `$` / `.` keys from body, params and queries before they reach Mongoose (Express 5-native replacement for the unmaintained `express-mongo-sanitize`, which crashes on Express 5) |
| Malformed payloads | Zod schemas on every write endpoint — unknown keys stripped, types coerced, bounds enforced |
| Cross-site requests | `cors` allow-list (default: the Vite dev origin only) |
| Header-based attacks | `helmet` — CSP, `X-Content-Type-Options`, frame protection, referrer policy, HSTS in production |
| Error disclosure | central handler returns typed envelopes; stack traces and internal messages suppressed outside development |
| Query abuse | server-side pagination with hard caps (`limit ≤ 50`) on every list endpoint |

## Authentication flow

```mermaid
sequenceDiagram
    autonumber
    participant B as Browser (SPA)
    participant S as Server
    participant D as MongoDB

    B->>S: POST /auth/register or /auth/login
    S->>D: findOne({ email })
    S->>S: register: bcrypt hash (cost 12) · login: bcrypt compare
    S-->>B: { user, token: JWT sub + role (HS256) }

    Note over B: stores token, injects<br/>Authorization: Bearer on every call

    B->>S: request with Bearer token
    S->>S: verify signature + expiry → 401 UNAUTHENTICATED on failure
    S->>D: load user by sub → 401 if account was deleted
    S->>S: attach req.user (role re-read from DB)
    alt admin route
        S->>S: role === admin ? continue : 403 FORBIDDEN
    end
    S-->>B: response
```

### Password policy

- Minimum 8 characters, must contain at least one letter and one number.
- Hashed with **bcrypt at cost 12** (`bcryptjs`) in a pre-save hook that only fires when
  the password field actually changed.
- Never logged, never returned — `select: false` on the schema plus a `toJSON` transform
  as a second line of defence.

### Session lifecycle

JWTs are stateless: **sign-out is client-side** (the SPA discards the token, clears the
Authorization header and redirects). Expired or tampered tokens are rejected server-side
on the next request. For an evaluation-scale deployment this is the standard, documented
trade-off; a production hardening path (refresh-token rotation or a short-lived denylist)
is noted in the architecture doc.

## Role-based access control

| Route family | Required |
| --- | --- |
| `POST /auth/register`, `POST /auth/login`, `GET /awards` | none |
| `GET /auth/me`, `POST /nominations`, `GET /nominations/me` | valid JWT (`role: user` or `admin`) |
| everything under `/api/admin/*` | valid JWT **and** `role: admin` |

The admin seed account is the only source of the admin role — registration always
creates `role: user`; there is no endpoint that can promote a user.

## Input validation

Every write endpoint parses its body/query through a **Zod schema**:

- unknown properties stripped (`.strip()`)
- declared types coerced and bounds-checked (lengths, enum membership, URL/email formats)
- failure → `422 VALIDATION_ERROR` with a `fieldErrors` map — no stack trace, no raw Zod dump

Business validation runs in the service layer *after* shape validation (duplicate
nomination, two-category limit, guardian-for-minors, award-active checks) and returns
specific conflict codes so the UI can render a precise, actionable message.

## Transport & headers

- `helmet` enabled globally (CSP, no-sniff, frameguard, referrer-policy, etc.)
- CORS restricted to `CORS_ORIGIN` — no wildcard-with-credentials
- Body size limited to 100 KB (`express.json({ limit: '100kb' })`) — blunt-force DoS hygiene
- Rate limits: 300 requests / 15 min / IP general; **20 / 15 min / IP on auth routes**;
  disabled under `NODE_ENV=test` so the automated suite is deterministic

## Secrets

- `JWT_SECRET` lives only in `server/.env` (git-ignored; `.env.example` documents the key).
- Boot fails fast in production if `JWT_SECRET` is missing or trivially weak — the server
  refuses to start with default credentials rather than run misconfigured.
