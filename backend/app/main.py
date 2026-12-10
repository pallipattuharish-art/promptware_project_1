"""FastAPI application entrypoint for Emergency Management API."""

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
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
