"""CometChat session endpoints (Phase B).

The frontend never sees the REST API key. It calls these routes with its normal
app JWT and gets back (a) the client-safe App ID + region and (b) a per-user auth
token to log into the CometChat SDK. The UID is always derived from the
authenticated session — never from the request body — so a caller can only ever
mint a token for themselves.

Available to EVERY role (member/moderator/support/admin): members chat with their
matches; staff use the report-escalation groups. So a "Chats" entry can live on
every role's dashboard and open the inbox in one tap.
"""
from fastapi import APIRouter, Depends, HTTPException, status

from .. import cometchat
from ..config import settings
from ..deps import get_current_user
from ..models import User
from ..schemas import ChatConfigOut, ChatTokenOut

router = APIRouter(prefix="/chat", tags=["chat"])


@router.get("/config", response_model=ChatConfigOut)
def chat_config(user: User = Depends(get_current_user)):
    """Client bootstrap config — App ID + region only (no secrets)."""
    return ChatConfigOut(
        app_id=settings.cometchat_app_id,
        region=settings.cometchat_region,
        configured=cometchat.is_configured(),
    )


@router.post("/token", response_model=ChatTokenOut)
def chat_token(user: User = Depends(get_current_user)):
    """Provision the caller's CometChat user (with role) and mint an auth token."""
    if not cometchat.is_configured():
        raise HTTPException(
            status.HTTP_503_SERVICE_UNAVAILABLE,
            "CometChat is not configured on the server (set COMETCHAT_APP_ID / REGION / REST_API_KEY).",
        )
    try:
        token = cometchat.mint_auth_token(user)
    except cometchat.CometChatError as exc:
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, f"Could not mint CometChat token: {exc}")
    return ChatTokenOut(
        uid=cometchat.uid_for(user.id),
        auth_token=token,
        app_id=settings.cometchat_app_id,
        region=settings.cometchat_region,
    )
