"""Auth + RBAC dependencies used to guard routes."""
from collections.abc import Iterable

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from .database import get_db
from .models import Role, User
from .security import decode_access_token

bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    if credentials is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Not authenticated")
    try:
        payload = decode_access_token(credentials.credentials)
        user_id = int(payload["sub"])
    except (jwt.PyJWTError, KeyError, ValueError):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid or expired token")

    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "User no longer exists")
    return user


def require_roles(*roles: Role):
    """Return a dependency that allows only the listed roles."""
    allowed: set[Role] = set(roles)

    def _guard(user: User = Depends(get_current_user)) -> User:
        if user.role not in allowed:
            raise HTTPException(
                status.HTTP_403_FORBIDDEN,
                f"Requires one of roles: {', '.join(r.value for r in _ordered(allowed))}",
            )
        return user

    return _guard


def _ordered(roles: Iterable[Role]) -> list[Role]:
    order = [Role.member, Role.moderator, Role.support, Role.admin]
    return [r for r in order if r in set(roles)]


# Convenience guards
require_member = require_roles(Role.member)
require_moderator = require_roles(Role.moderator, Role.admin)
require_support = require_roles(Role.support, Role.admin)
require_staff = require_roles(Role.moderator, Role.support, Role.admin)
require_admin = require_roles(Role.admin)
