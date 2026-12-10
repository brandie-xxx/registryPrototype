"""Serve the built React app and the API from one process.

After a deploy there is a single URL for both: `/api/*` answers JSON and every
other path returns the SPA shell, so client-side navigation works on refresh.
During development, Vite (port 5173) proxies `/api` here instead (see
vite.config.js), which keeps hot reload in the browser.
"""

from __future__ import annotations

from pathlib import Path

from fastapi import FastAPI
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from starlette.exceptions import HTTPException as StarletteHTTPException
from starlette.types import Scope

# The build output sits next to the repository root: <repo>/dist
DIST_DIR = Path(__file__).resolve().parents[2] / "dist"


class SinglePageApp(StaticFiles):
    """Static files, falling back to index.html for client-side routes.

    Only page-like paths get the shell. A missing asset keeps its 404 so a
    broken build or typo shows up instead of silently loading the app again.
    """

    # Keep Starlette from short-circuiting a missing file with its own 404;
    # the HTTPException below becomes the chance to serve the SPA shell.
    async def get_response(self, path: str, scope: Scope):
        # Only a plain GET for a page path may fall back to the shell. Query
        # strings (e.g. ?status=Declined) must reach the API: answering them
        # with index.html would hide an API route behind the app.
        has_query = bool(scope.get("query_string"))
        page_like = "." not in path.rsplit("/", 1)[-1]
        try:
            return await super().get_response(path, scope)
        except StarletteHTTPException as exc:
            allowed = scope["method"] in ("GET", "HEAD") and page_like and not has_query
            if exc.status_code == 404 and allowed:
                return FileResponse(DIST_DIR / "index.html", status_code=200)
            raise


def mount_frontend(app: FastAPI) -> bool:
    """Attach the built UI when it exists. Returns whether it was mounted."""
    if not (DIST_DIR / "index.html").exists():
        return False

    @app.get("/healthz", include_in_schema=False)
    def site_health() -> JSONResponse:
        return JSONResponse({"status": "ok", "ui": True})

    # API routes are registered first, so "api" is never served as a file.
    app.mount("/", SinglePageApp(directory=DIST_DIR, html=True), name="ui")
    return True
