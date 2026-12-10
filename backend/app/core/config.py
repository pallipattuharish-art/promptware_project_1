"""Application configuration loaded from environment variables."""

from functools import lru_cache
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Centralized settings with safe defaults and zero hardcoded secrets."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    ENVIRONMENT: str = "development"
    APP_NAME: str = "Emergency Management API"
    APP_VERSION: str = "1.0.0"

    # Supabase
    SUPABASE_URL: str = ""
    SUPABASE_ANON_KEY: str = ""
    SUPABASE_SERVICE_ROLE_KEY: str = ""
    SUPABASE_JWT_SECRET: str = ""

    # Google & Weather Integrations
    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-2.5-flash"
    GOOGLE_MAPS_API_KEY: str = ""
    WEATHER_API_KEY: str = ""
    WEATHER_PROVIDER: str = "openweathermap"

    # CORS
    FRONTEND_URL: str = "http://localhost:5173"
    ADMIN_URL: str = "http://localhost:5174"

    @property
    def cors_origins(self) -> List[str]:
        origins = [
            "http://localhost:5173",
            "http://localhost:5174",
            "http://127.0.0.1:5173",
            "http://127.0.0.1:5174",
        ]
        for url in (self.FRONTEND_URL, self.ADMIN_URL):
            cleaned = url.strip().rstrip("/")
            if cleaned and cleaned not in origins:
                origins.append(cleaned)
        return origins

    @staticmethod
    def _is_real_secret(val: str) -> bool:
        cleaned = (val or "").strip()
        return bool(cleaned and not cleaned.startswith("your-"))

    @property
    def supabase_configured(self) -> bool:
        return self._is_real_secret(self.SUPABASE_URL) and self._is_real_secret(
            self.SUPABASE_SERVICE_ROLE_KEY
        )

    @property
    def gemini_configured(self) -> bool:
        return self._is_real_secret(self.GEMINI_API_KEY)

    @property
    def maps_configured(self) -> bool:
        return self._is_real_secret(self.GOOGLE_MAPS_API_KEY)

    @property
    def weather_configured(self) -> bool:
        return self._is_real_secret(self.WEATHER_API_KEY)


@lru_cache
def get_settings() -> Settings:
    return Settings()
