"""Server-side CometChat integration (Phase B).

This is the BACKEND half of the CometChat integration: it maps every app user to
a CometChat user (with role), mints per-user **auth tokens** for clients to log in
with, and enforces the dating privacy model on the CometChat side —

  * 1:1 chat/calling is only ever surfaced by clients on an **active Match**; when a
    match is revoked (unmatch/block) we hard-revoke it in CometChat by **blocking the
    pair** (block is symmetric — it kills messages AND calls both directions). A later
    re-match **unblocks** them again.
  * each **escalated Report** opens a **staff-only private group** (moderator + support
    + admin, never members) for group chat + group voice/video; resolving/dismissing the
    report deletes the group.

Ground truth: CometChat Chat REST API v3
(https://www.cometchat.com/docs/rest-api/{users,auth-tokens,groups,group-members,blocked-users}).
Auth: `apikey` header carrying the fullAccess REST API Key (server-only). App ID +
region live in the URL. The Auth Key is NOT used server-side.

Everything here is **best-effort and non-fatal**: if CometChat is unconfigured or a
call fails, the core dating API still works — the local DB (`Match.active`) remains the
source of truth and clients gate on `chat_unlocked`. Only the token endpoint surfaces a
CometChat failure to the caller (it cannot log a user in without a token).
"""
from __future__ import annotations

import logging
import random
import time

import httpx

from .config import settings
from .models import Role, User

log = logging.getLogger("app.cometchat")

# Roles mirror the app's RBAC roles 1:1 so a CometChat user carries its app role.
_APP_ROLES = [Role.member, Role.moderator, Role.support, Role.admin]

_RETRYABLE = {429, 500, 502, 503, 504}
_TIMEOUT = httpx.Timeout(10.0)

# Provision the RBAC roles in CometChat once per process (idempotent, best-effort).
_roles_ensured = False


class CometChatError(RuntimeError):
    """Raised when a required CometChat REST call fails (e.g. minting a token)."""


def is_configured() -> bool:
    return settings.cometchat_configured


def uid_for(user_id: int) -> str:
    """Stable CometChat UID for an app user (our server-side id is the source of truth)."""
    return str(user_id)


def _headers() -> dict[str, str]:
    # `apikey` (lowercase) is the documented header; `appId` is redundant with the URL
    # subdomain but harmless. The REST key never leaves the server.
    return {
        "apikey": settings.cometchat_rest_api_key,
        "appId": settings.cometchat_app_id,
        "Content-Type": "application/json",
        "Accept": "application/json",
    }


def _request(
    method: str,
    path: str,
    *,
    json: dict | None = None,
    max_attempts: int = 3,
) -> httpx.Response:
    """Call the CometChat REST API with light retry on 429/5xx. Returns the Response.

    Raises CometChatError only on transport failure or exhausted retries; the caller
    inspects `response.status_code` (e.g. to tolerate 409 "already exists").
    """
    url = f"{settings.cometchat_base_url}{path}"
    last_exc: Exception | None = None
    for attempt in range(1, max_attempts + 1):
        try:
            resp = httpx.request(method, url, headers=_headers(), json=json, timeout=_TIMEOUT)
        except httpx.HTTPError as exc:  # network/timeout — retry then give up
            last_exc = exc
            log.warning("CometChat %s %s transport error (attempt %d): %s", method, path, attempt, exc)
        else:
            if resp.status_code in _RETRYABLE and attempt < max_attempts:
                retry_after = resp.headers.get("Retry-After")
                delay = float(retry_after) if retry_after else 0.5 * 2 ** (attempt - 1)
                time.sleep(min(delay, 4.0) + random.random() * 0.2)
                continue
            return resp
        time.sleep(min(0.5 * 2 ** (attempt - 1), 4.0))
    raise CometChatError(f"CometChat {method} {path} failed after {max_attempts} attempts: {last_exc}")


def _ensure_roles() -> None:
    """Create the four RBAC roles in CometChat (idempotent). Best-effort, once per process."""
    global _roles_ensured
    if _roles_ensured:
        return
    for role in _APP_ROLES:
        try:
            resp = _request(
                "POST",
                "/roles",
                json={"role": role.value, "name": role.value.capitalize(),
                      "description": f"Dating app {role.value} role"},
            )
            # 409, or 400 "role has already ..." on some app versions == already exists.
            already = resp.status_code == 400 and "already" in resp.text.lower()
            if resp.status_code not in (200, 201, 409) and not already:
                log.warning("CometChat create role %s -> %s: %s", role.value, resp.status_code, resp.text[:200])
        except CometChatError as exc:
            log.warning("CometChat create role %s failed: %s", role.value, exc)
    _roles_ensured = True


def _user_body(user: User) -> dict:
    """Map an app User -> CometChat user payload, carrying the RBAC role."""
    return {
        "uid": uid_for(user.id),
        "name": user.profile.display_name if user.profile else user.name,
        "role": user.role.value,  # top-level RBAC role on the CometChat user
        "metadata": {"role": user.role.value, "app_user_id": user.id, "@private": {"email": user.email}},
        "tags": [f"role:{user.role.value}", "app:dating"],
    }


def ensure_user(user: User) -> None:
    """Provision (or refresh) the CometChat user mirroring this app user + role.

    Idempotent: creates on first sight, otherwise keeps name/role in sync. Raises
    CometChatError if the user cannot be provisioned (the token flow depends on it).
    """
    if not is_configured():
        raise CometChatError("CometChat is not configured (missing app id / region / REST key)")
    _ensure_roles()
    body = _user_body(user)
    resp = _request("POST", "/users", json=body)
    if resp.status_code in (200, 201):
        return
    # "Already exists" is reported as 409 on some app versions and 400 on others —
    # both mean the user is present, so fall through to an idempotent update.
    exists = resp.status_code == 409 or (resp.status_code == 400 and "already exists" in resp.text.lower())
    if exists:
        upd = {k: body[k] for k in ("name", "role", "metadata", "tags")}
        put = _request("PUT", f"/users/{uid_for(user.id)}", json=upd)
        if put.status_code not in (200, 201):
            log.warning("CometChat update user %s -> %s: %s", user.id, put.status_code, put.text[:200])
        return
    raise CometChatError(f"CometChat create user {user.id} -> {resp.status_code}: {resp.text[:200]}")


def mint_auth_token(user: User) -> str:
    """Provision the user then mint a per-user auth token for client SDK login."""
    ensure_user(user)
    resp = _request("POST", f"/users/{uid_for(user.id)}/auth_tokens", json={})
    if resp.status_code not in (200, 201):
        raise CometChatError(f"CometChat mint token {user.id} -> {resp.status_code}: {resp.text[:200]}")
    try:
        return resp.json()["data"]["authToken"]
    except (KeyError, ValueError) as exc:
        raise CometChatError(f"CometChat token response malformed: {exc}") from exc


# --- 1:1 gating (block == revoke chat + calling, both directions) ---------------

def _block_one_way(blocker_uid: str, blocked_uid: str, *, block: bool) -> None:
    method = "POST" if block else "DELETE"
    resp = _request(method, f"/users/{blocker_uid}/blockedusers", json={"blockedUids": [blocked_uid]})
    verb = "block" if block else "unblock"
    if resp.status_code not in (200, 201, 204):
        log.warning("CometChat %s %s<-%s -> %s: %s", verb, blocker_uid, blocked_uid, resp.status_code, resp.text[:200])
        return
    # The API returns 200 even for per-user failures — the real result is in
    # data[uid].success. Surface those so a silently-missed block is visible.
    try:
        entry = resp.json().get("data", {}).get(blocked_uid)
    except ValueError:
        entry = None
    if isinstance(entry, dict) and entry.get("success") is False:
        log.warning("CometChat %s %s<-%s not applied: %s", verb, blocker_uid, blocked_uid, entry.get("message"))


def revoke_pair(a: User, b: User) -> None:
    """Block/unmatch: hard-revoke 1:1 chat AND calling between the pair in CometChat.

    Blocks symmetrically so an in-flight or future call cannot start either direction.
    Both users are provisioned first — blocking a UID that doesn't yet exist is a no-op.
    """
    if not is_configured():
        log.debug("CometChat not configured; skipping revoke_pair(%s,%s)", a.id, b.id)
        return
    try:
        ensure_user(a)
        ensure_user(b)
        ua, ub = uid_for(a.id), uid_for(b.id)
        _block_one_way(ua, ub, block=True)
        _block_one_way(ub, ua, block=True)
    except CometChatError as exc:
        log.warning("CometChat revoke_pair(%s,%s) failed: %s", a.id, b.id, exc)


def restore_pair(a: User, b: User) -> None:
    """Re-match: unblock the pair so chat + calling work again."""
    if not is_configured():
        return
    try:
        ensure_user(a)
        ensure_user(b)
        ua, ub = uid_for(a.id), uid_for(b.id)
        _block_one_way(ua, ub, block=False)
        _block_one_way(ub, ua, block=False)
    except CometChatError as exc:
        log.warning("CometChat restore_pair(%s,%s) failed: %s", a.id, b.id, exc)


# --- Report-escalation staff group (group chat + group voice/video) -------------

def report_guid(report_id: int) -> str:
    return f"report-{report_id}"


def open_report_group(report_id: int, staff: list[User]) -> None:
    """Open the staff-only private review group for an escalated report.

    Members are moderators + support + admins only (never members). Group chat +
    group voice/video happen here so reviewers can confer on the evidence.
    """
    if not is_configured():
        log.debug("CometChat not configured; skipping open_report_group(%s)", report_id)
        return
    if not staff:
        return
    try:
        for u in staff:
            ensure_user(u)
        admins = [uid_for(u.id) for u in staff if u.role is Role.admin]
        rest = [uid_for(u.id) for u in staff if u.role is not Role.admin]
        owner = admins[0] if admins else uid_for(staff[0].id)
        guid = report_guid(report_id)
        body = {
            "guid": guid,
            "name": f"Report #{report_id} review",
            "type": "private",  # hidden; members can only be added by admin — never a member joins
            "owner": owner,
            "description": f"Staff-only escalation review for report #{report_id}",
            "metadata": {"report_id": report_id, "staff_only": True},
            "tags": ["report-escalation", f"report:{report_id}"],
            "members": {"admins": admins, "participants": rest},
        }
        resp = _request("POST", "/groups", json=body)
        if resp.status_code == 409:  # group exists -> (re)add current staff
            _request("POST", f"/groups/{guid}/members",
                     json={"admins": admins, "participants": rest})
        elif resp.status_code not in (200, 201):
            log.warning("CometChat open_report_group(%s) -> %s: %s", report_id, resp.status_code, resp.text[:200])
    except CometChatError as exc:
        log.warning("CometChat open_report_group(%s) failed: %s", report_id, exc)


def close_report_group(report_id: int) -> None:
    """Delete the staff review group when the report is resolved/dismissed."""
    if not is_configured():
        return
    try:
        resp = _request("DELETE", f"/groups/{report_guid(report_id)}")
        if resp.status_code not in (200, 204, 404):
            log.warning("CometChat close_report_group(%s) -> %s: %s", report_id, resp.status_code, resp.text[:200])
    except CometChatError as exc:
        log.warning("CometChat close_report_group(%s) failed: %s", report_id, exc)
