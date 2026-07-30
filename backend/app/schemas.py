"""Pydantic request/response schemas."""
from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from .models import LikeKind, ReportStatus, Role, UserStatus


# ---- Auth ----
class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: "UserOut"


# ---- User / Profile ----
class ProfileOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    display_name: str
    age: int
    bio: str
    photos: list[str]
    prefs: dict


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    role: Role
    name: str
    email: EmailStr
    status: UserStatus


class MeOut(UserOut):
    profile: ProfileOut | None = None


class ProfileUpdate(BaseModel):
    display_name: str | None = None
    age: int | None = Field(default=None, ge=18, le=120)
    bio: str | None = None
    prefs: dict | None = None


# ---- Discovery ----
class DiscoveryCard(BaseModel):
    user_id: int
    display_name: str
    age: int
    bio: str
    photos: list[str]
    prefs: dict


# ---- Likes / Matches ----
class LikeRequest(BaseModel):
    to_user_id: int
    kind: LikeKind = LikeKind.like


class LikeResult(BaseModel):
    recorded: bool
    matched: bool
    match_id: int | None = None


class MatchOut(BaseModel):
    id: int
    other_user_id: int
    other_display_name: str
    created_at: datetime
    active: bool
    # Phase B seam: True only when a chat/call may exist between these two members.
    chat_unlocked: bool


# ---- Reports / Blocks ----
class ReportRequest(BaseModel):
    target_user_id: int
    reason: str
    evidence_ref: str = ""


class ReportOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    target_user_id: int
    reporter_id: int
    reason: str
    evidence_ref: str
    status: ReportStatus
    created_at: datetime


class BlockRequest(BaseModel):
    blocked_user_id: int


class BlockOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    user_id: int
    blocked_user_id: int


# ---- Staff actions ----
class ReportStatusUpdate(BaseModel):
    status: ReportStatus


class ModerationAction(BaseModel):
    reason: str = ""


class AuditOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    actor_id: int
    action: str
    target: str
    detail: str
    created_at: datetime


class SettingsOut(BaseModel):
    app_name: str
    environment: str
    total_users: int
    total_matches: int
    open_reports: int


# ---- CometChat (Phase B) ----
class ChatConfigOut(BaseModel):
    """Client-safe CometChat config — App ID + region only, never the REST key."""
    app_id: str
    region: str
    configured: bool


class ChatTokenOut(BaseModel):
    """Backend-minted CometChat session for the authenticated caller."""
    uid: str
    auth_token: str
    app_id: str
    region: str


TokenResponse.model_rebuild()
