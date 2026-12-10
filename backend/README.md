# MICT EDMS backend

FastAPI service for the registry: sign-in with a second factor, the record
register, custody (issue / return), intake and despatch, the departmental
mailbox, the repository and the audit trail. SQLite is used so there is nothing
to provision — the same code runs on a laptop and on the hosted preview.

```
backend/
  app/
    main.py         FastAPI app, CORS, mounting the built UI
    config.py       settings from EDMS_* environment variables
    db.py           schema + additive migrations
    seed.py         first-run prototype data
    security.py     PBKDF2 passwords, hashed one-time codes, JWT sessions
    deps.py         auth dependency, role permissions, audit logging
    mappers.py      row → API shape
    routers/        auth, records, dispatches, repository, audit + overview
    server.py       serves dist/ with SPA fallback (single-server deploy)
  tests/test_api.py end-to-end checks (36 assertions, no extra dependencies)
  requirements.txt
```

## Run locally

```bash
python -m venv .venv
.venv\Scripts\activate            # Windows
pip install -r backend/requirements.txt

# optional: copy backend/.env.example to backend/.env and set EDMS_SECRET_KEY
uvicorn app.main:app --app-dir backend --reload --port 8000
```

Then, in a second terminal, run the UI: `npm run dev`. Vite proxies `/api` to
`127.0.0.1:8000`, so open <http://localhost:5173>. The API documentation is at
<http://localhost:8000/docs>.

## Accounts (prototype)

Every seeded account uses password `demo123`. The one-time code is returned by
the API (`demo_code`) while `EDMS_SHOW_DEMO_CODE=true`, which is what the
preview needs; turn it off once a real authenticator is wired.

| Role | Address | May |
| --- | --- | --- |
| Registry | `t.moyo@mict.gov.zw` | read/write records, custody, despatch, repository; read audit |
| Department | `e.kanyemba@mict.gov.zw` | read its own mail, send receipts, reply, unlock with PIN `1234` |
| Audit | `r.nyandoro@mict.gov.zw` | read-only records, repository, audit trail |

## Checks

```bash
python -m tests.test_api        # from backend/
```

Covers sign-in (wrong code, single use), role gates, the full custody cycle,
despatch → inbox → read receipt → reply, confidential PIN, uploads and the audit
trail.

## Configuration

| Variable | Default | Notes |
| --- | --- | --- |
| `EDMS_SECRET_KEY` | random per process | **set this in production** — otherwise sessions end on restart |
| `EDMS_DATA_DIR` | `backend/var` | SQLite file and uploads; mount a disk at `/data` when hosted |
| `EDMS_TOKEN_TTL_MINUTES` | `480` | session lifetime |
| `EDMS_SHOW_DEMO_CODE` | `true` | include the one-time code in `/auth/sign-in` |
| `EDMS_MAX_UPLOAD_BYTES` | `26214400` | 25 MB per document |

Vercel preview origins (`*.vercel.app`) are allowed by default through
`EDMS_CORS_ORIGIN_REGEX`; add other hosts with `EDMS_CORS_ORIGINS` (a JSON
list).

## Deploying one server for UI + API

Vercel cannot run a long-lived Python process, so the preview is deployed as a
single container: the React app is built, FastAPI serves `dist/` and `/api/*`,
and SQLite/uploads live on a persistent disk.

- **Render** — `render.yaml` is included: Docker build, health check
  `/api/health`, 1 GB disk at `/data`.
- **Railway** — `railway.json` is included; add a volume at `/data`.
- **Anywhere with Docker**:

  ```bash
  docker build -t mict-edms .
  docker run -p 8000:8000 -e EDMS_SECRET_KEY="$(python -c 'import secrets;print(secrets.token_urlsafe(48))')" -v edms-data:/data mict-edms
  ```

The frontend calls `/api` on its own origin, so no API URL needs configuring.
