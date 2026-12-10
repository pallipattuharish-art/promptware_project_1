"""Authentication, JWT verification, and Role-Based Access Control (RBAC)."""

from dataclasses import dataclass
from typing import Callable, Iterable, Optional
import jwt
from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from app.core.config import get_settings
from app.core.supabase_client import get_supabase_admin

bearer_scheme = HTTPBearer(auto_error=False)

VALID_ROLES = (
    "citizen",
    "emergency_responder",
    "supplier",
    "logistics_coordinator",
    "admin",
)


@dataclass
class AuthenticatedUser:
    id: str
    email: str
    role: str
    full_name: str = ""
    is_active: bool = True


def _decode_supabase_jwt(token: str) -> dict:
    settings = get_settings()
    if settings.SUPABASE_JWT_SECRET:
        try:
            return jwt.decode(
                token,
                settings.SUPABASE_JWT_SECRET,
                algorithms=["HS256"],
                audience="authenticated",
            )
        except jwt.ExpiredSignatureError:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Authentication token has expired.",
            )
        except jwt.InvalidTokenError as exc:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=f"Invalid authentication token: {exc}",
            )

    # Fallback: verify via Supabase Auth API when JWT secret is not provided locally
    sb = get_supabase_admin()
    if sb is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication service is not configured.",
        )
    try:
        user_resp = sb.auth.get_user(token)
        if not user_resp or not user_resp.user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired session token.",
            )
        return {"sub": user_resp.user.id, "email": user_resp.user.email or ""}
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not verify authentication token.",
        )


def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
) -> AuthenticatedUser:
    """Validate Bearer JWT and load the user's authoritative role from profiles."""
    if not credentials or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authorization header with Bearer token is required.",
        )

    payload = _decode_supabase_jwt(credentials.credentials)
    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token missing subject claim.",
        )

    sb = get_supabase_admin()
    if sb is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Supabase is not configured on the backend.",
        )

    res = sb.table("profiles").select("*").eq("id", user_id).limit(1).execute()
    rows = res.data or []
    if not rows:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User profile not found or not provisioned.",
        )

    profile = rows[0]
    if not profile.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is deactivated.",
        )

    return AuthenticatedUser(
        id=profile["id"],
        email=profile.get("email", payload.get("email", "")),
        role=profile.get("role", "citizen"),
        full_name=profile.get("full_name", ""),
        is_active=profile.get("is_active", True),
    )


def get_optional_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
) -> AuthenticatedUser:
    """
    Return the authenticated user if a valid Bearer token is provided,
    otherwise return an anonymous public operator context for open-access routes.
    Privileged admin routes still enforce get_current_user + require_roles('admin').
    """
    if not credentials or not credentials.credentials:
        return AuthenticatedUser(
            id="00000000-0000-0000-0000-000000000000",
            email="public-operator@local",
            role="public_operator",
            full_name="Public Operator",
            is_active=True,
        )
    return get_current_user(credentials)


def require_roles(*allowed_roles: str) -> Callable:
    """Dependency factory enforcing that the authenticated user holds one of allowed_roles."""

    def _checker(user: AuthenticatedUser = Depends(get_current_user)) -> AuthenticatedUser:
        if user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Insufficient permissions. Required role: {', '.join(allowed_roles)}.",
            )
        return user

    return _checker


def get_client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"
