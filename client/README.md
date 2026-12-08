# OCAI Awards 2026 — Client (React SPA)

The customer-facing nomination portal and the admin console for the OCAI Awards
2026 programme. Built with **React 19 + Vite**, **React Router v7**, **Axios**
and a bespoke responsive CSS token system. All sample data is fictional.

> For the full project (backend API, MongoDB schema, seed data, Postman
> collection, testing), see the [repository root README](../README.md).

## Requirements

- Node.js ≥ 20
- The backend API running (see `server/` in the repo root) — by default the
  client expects it at `http://localhost:5000`.

## Quick start

```bash
npm install
npm run dev        # → http://localhost:5173
```

| Script | Purpose |
| --- | --- |
| `npm run dev` | Vite dev server with HMR |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Serve the production build locally |

## Environment variables

Optional `client/.env`:

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_API_URL` | `http://localhost:5000` | Base URL of the backend API |

## Structure

```
src/
├── api/client.js          ← axios instance, JWT interceptor, base URL from env
├── context/
│   ├── AuthContext.jsx    ← session state, localStorage token, /auth/me hydration
│   └── ToastContext.jsx   ← notification toasts
├── components/
│   ├── Hero.jsx           ← full-viewport home hero (GSAP choreography)
│   ├── Masthead.jsx       ← site nav for interior pages + mobile sheet
│   ├── Footer.jsx · Field.jsx · Pagination.jsx
│   ├── StatusBadge.jsx · EmptyState.jsx · ProtectedRoute.jsx (auth/admin guards)
├── pages/
│   ├── AwardsPage.jsx     ← dynamic award catalogue, search + age-group filter
│   ├── RegisterPage.jsx · LoginPage.jsx
│   ├── NominatePage.jsx   ← self/someone, conditional 8–17 guardian block
│   ├── MyNominationsPage.jsx
│   ├── NotFoundPage.jsx
│   └── admin/             ← AdminLayout, Dashboard, Nominations (review + remarks),
│                            Awards (create/edit/toggle), Users
└── styles/                ← tokens, base, components, catalogue, hero, admin
```

## Design system

Ceremonial-editorial reimagining — a dusk-sky gradient canvas with glass
surfaces, Playfair/Fraunces display type and a Syne-accented hero. Full token
reference, responsive behaviour and accessibility notes:
[docs/UI-DESIGN.md](../docs/UI-DESIGN.md).
