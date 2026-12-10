"""Modular Weather Monitoring Service (OpenWeatherMap provider)."""

from typing import Any, Dict, Optional
import httpx
from app.core.config import get_settings


async def fetch_weather(
    latitude: Optional[float] = None,
    longitude: Optional[float] = None,
    region: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Fetch current weather conditions from the configured weather provider.
    Never fabricates weather data if WEATHER_API_KEY is missing or the API fails.
    """
    settings = get_settings()
    if not settings.weather_configured:
        return {
            "available": False,
            "configured": False,
            "provider": settings.WEATHER_PROVIDER,
            "reason": "WEATHER_API_KEY is not configured. Awaiting weather API credentials.",
        }

    params: Dict[str, Any] = {
        "appid": settings.WEATHER_API_KEY,
        "units": "metric",
    }
    if latitude is not None and longitude is not None:
        params["lat"] = latitude
        params["lon"] = longitude
    elif region:
        params["q"] = region
    else:
        return {
            "available": False,
            "configured": True,
            "provider": settings.WEATHER_PROVIDER,
            "reason": "Coordinates or region name required to query weather.",
        }

    url = "https://api.openweathermap.org/data/2.5/weather"
    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.get(url, params=params)
            if resp.status_code != 200:
                return {
                    "available": False,
                    "configured": True,
                    "provider": settings.WEATHER_PROVIDER,
                    "status_code": resp.status_code,
                    "reason": f"Weather provider returned HTTP {resp.status_code}.",
                }
            data = resp.json()
            rain_1h = (data.get("rain") or {}).get("1h", 0.0)
            wind_speed = (data.get("wind") or {}).get("speed", 0.0)
            weather_desc = (data.get("weather") or [{}])[0].get("description", "unknown")
            temp_c = (data.get("main") or {}).get("temp")

            risk_level = "low"
            if rain_1h >= 20 or wind_speed >= 18:
                risk_level = "critical"
            elif rain_1h >= 8 or wind_speed >= 12:
                risk_level = "high"
            elif rain_1h >= 2 or wind_speed >= 8:
                risk_level = "medium"

            return {
                "available": True,
                "configured": True,
                "provider": settings.WEATHER_PROVIDER,
                "location": data.get("name") or region,
                "temperature_c": temp_c,
                "condition": weather_desc,
                "rain_1h_mm": rain_1h,
                "wind_speed_ms": wind_speed,
                "humidity_pct": (data.get("main") or {}).get("humidity"),
                "weather_risk_level": risk_level,
            }
    except httpx.TimeoutException:
        return {
            "available": False,
            "configured": True,
            "provider": settings.WEATHER_PROVIDER,
            "reason": "Weather API request timed out.",
        }
    except Exception as exc:
        return {
            "available": False,
            "configured": True,
            "provider": settings.WEATHER_PROVIDER,
            "reason": f"Weather API error: {exc}",
        }
