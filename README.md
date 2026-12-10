# MICT EDMS — Registry prototype

The electronic document and records management system (EDMS) for the
**Ministry of Information Communication Technology, Postal and Courier
Services**: a React front end and a Python (FastAPI + SQLite) API that together
cover both sides of the registry ledger —

- the **registry desk** — intake and routing, a custody desk for issuing and
  receiving folders, the record register and the audit trail;
- the **departmental inbox** — receiving dispatches, sending read receipts and
  replying to the registry.

## Run it

Two processes in development:

```bash
# 1. API
python -m venv .venv
.venv\Scripts\activate
pip install -r backend/requirements.txt
uvicorn app.main:app --app-dir backend --reload --port 8000

# 2. UI (second terminal)
npm install
npm run dev          # http://localhost:5173, /api proxied to :8000
```

The API documentation lives at <http://localhost:8000/docs>. For a single
process that serves both (as the hosted preview does):

```bash
npm run build
uvicorn app.main:app --app-dir backend --port 8000   # http://localhost:8000
```

## Accounts

The sign-in screen lists three profiles. Pick one, continue, and the one-time
code appears on screen.

| Profile | Address | Lands on |
| --- | --- | --- |
| Registry | `t.moyo@mict.gov.zw` | Overview, intake, custody desk, repository, register, audit trail |
| Department | `e.kanyemba@mict.gov.zw` | Secure inbox |
| Audit | `r.nyandoro@mict.gov.zw` | Read-only overview, audit trail, repository |

Shared password `demo123`; departmental PIN `1234` for confidential dispatches.

## Project layout

```
src/                     React app
  App.jsx                role-aware shell, session restore
  pages/                 one file per screen
  components/            design system primitives (see DESIGN.md)
  lib/api.js             the API client (all requests go through here)
  lib/useResource.js     data loading hooks
  data/registry.js       constants and date/number formatting
backend/                 Python API (see backend/README.md)
  app/                   FastAPI application
  tests/test_api.py      36 end-to-end checks
Dockerfile               UI + API in one image
render.yaml / railway.json   one-server deploy presets
```

## Checks

```bash
npm run lint && npm run build
cd backend && python -m tests.test_api
```

## Branches and review

| Branch | Purpose |
| --- | --- |
| `main` | deployed preview (Vercel, UI only) |
| `design/*` | design uplift — `design/2026-ui-upgrade` |
| `feature/*` | feature work, including the Python backend |

Keep one screen or one area per pull request, include a screenshot for visual
changes, and make sure both checks above pass. UI conventions are documented in
[`src/components/DESIGN.md`](src/components/DESIGN.md).
