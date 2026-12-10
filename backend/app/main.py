"""Application entry point.

Run locally:   uvicorn app.main:app --reload --port 8000   (from backend/)
On Vercel:     api/index.py imports `app` from here.
"""

from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, RedirectResponse

from .config import get_settings
from .db import init_db
from .routers import access_requests, audit, auth, dispatches, records, repository
from .seed import seed
from .server import mount_frontend


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    seed()
    yield


app = FastAPI(
    title="MICT EDMS API",
    description=(
        "Records, custody and despatch services for the Ministry of Information "
        "Communication Technology, Postal and Courier Services."
    ),
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs",
    openapi_url="/openapi.json",
)

settings = get_settings()

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_origin_regex=settings.cors_origin_regex,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(access_requests.router)
app.include_router(records.router)
app.include_router(dispatches.router)
app.include_router(repository.router)
app.include_router(audit.router)


@app.get("/api/health", tags=["system"])
def health() -> JSONResponse:
    return JSONResponse(
        {
            "status": "ok",
            "service": "mict-edms",
            "version": app.version,
            "demo_code": settings.show_demo_code,
        }
    )


# When the built UI is present it is served at "/", otherwise send visitors to
# the API documentation so a bare deploy is still useful.
if not mount_frontend(app):

    @app.get("/", include_in_schema=False)
    def root() -> RedirectResponse:
        return RedirectResponse(url="/docs")
