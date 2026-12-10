"""FastAPI application entrypoint for Emergency Management API."""

from pathlib import Path
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address

from app.api import admin, ai, ai_safety, auth, emergencies, health, logistics, notifications, orders, resources, settings as settings_api, suppliers, weather
from app.core.config import get_settings

settings = get_settings()
limiter = Limiter(key_func=get_remote_address, default_limits=["120/minute"])

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="AI-Powered Disaster Response & Supply Chain Coordination API",
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=500,
        content={"detail": "An internal server error occurred. Please try again later."},
    )


for router in (
    health.router,
    auth.router,
    emergencies.router,
    resources.router,
    suppliers.router,
    orders.router,
    logistics.router,
    notifications.router,
    ai.router,
    ai_safety.router,
    settings_api.router,
    weather.router,
    admin.router,
):
    app.include_router(router, prefix="/api")


# Unified local serving: when frontend/dist and admin/dist exist locally,
# serve everything from one localhost URL (http://localhost:8000/).
# On Render (backend-only deploy), these directories do not exist and are skipped.
_ROOT_DIR = Path(__file__).resolve().parents[2]
_ADMIN_DIST = _ROOT_DIR / "admin" / "dist"
_FRONTEND_DIST = _ROOT_DIR / "frontend" / "dist"

if _ADMIN_DIST.is_dir():
    _admin_assets = _ADMIN_DIST / "assets"
    if _admin_assets.is_dir():
        app.mount("/admin/assets", StaticFiles(directory=str(_admin_assets)), name="admin-assets")

    @app.get("/admin", include_in_schema=False)
    @app.get("/admin/{full_path:path}", include_in_schema=False)
    async def serve_admin_spa(full_path: str = ""):
        target = _ADMIN_DIST / full_path
        if full_path and target.is_file():
            return FileResponse(str(target))
        return FileResponse(str(_ADMIN_DIST / "index.html"))

if _FRONTEND_DIST.is_dir():
    _frontend_assets = _FRONTEND_DIST / "assets"
    if _frontend_assets.is_dir():
        app.mount("/assets", StaticFiles(directory=str(_frontend_assets)), name="frontend-assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    async def serve_frontend_spa(full_path: str = ""):
        if full_path.startswith("api"):
            return JSONResponse(status_code=404, content={"detail": "Not found"})
        target = _FRONTEND_DIST / full_path
        if full_path and target.is_file():
            return FileResponse(str(target))
        return FileResponse(str(_FRONTEND_DIST / "index.html"))
