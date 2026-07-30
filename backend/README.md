# Dating App — Backend

FastAPI backend for a dating app. Members discover and like each other; a **mutual
like creates a Match**; moderators keep it safe; support helps; admins own the
platform. **Phase B** adds the server-side **CometChat** integration — per-user auth
tokens, role mapping, match-gated 1:1 chat + calling, and staff-only report-escalation
groups (see [CometChat integration](#cometchat-integration-phase-b)).

> Part of a monorepo. This folder is the **backend** service. Other clients
> (Next.js web, React Native app) consume this API over REST. Every user has a
> **stable server-side id + role**, which later maps 1:1 to CometChat users.

## Stack

- **Python 3.12 / FastAPI**, SQLAlchemy 2.0 ORM, SQLite (zero-config demo DB).
- **JWT bearer auth** (PyJWT), password hashing via passlib `pbkdf2_sha256`
  (pure-python, no native build deps → clean slim Docker image).
- Deterministic **seed on startup** — no empty states.

## Roles (RBAC)

| Role | Can do |
|------|--------|
| `member` | build profile, swipe/like, see matches, report/block |
| `moderator` | report queue, member detail, warn/suspend, photo-review queue |
| `support` | account-help queue, limited account view |
| `admin` | platform settings, staff management, full audit (superset of staff routes) |

Every route is guarded by role via FastAPI dependencies (`app/deps.py`). `admin`
implicitly satisfies the moderator/support guards.

## Domain entities

`User(id, role, name, email, status)` · `Profile(userId, displayName, age, bio, photos[], prefs)`
· `Like(fromUserId, toUserId, kind: like|pass)` · `Match(id, userAId, userBId, createdAt, active)`
· `Report(id, targetUserId, reporterId, reason, evidenceRef, status)` · `Block(userId, blockedUserId)`
· `AuditLog` (privileged-action trail).

## API

Auth / self
- `POST /auth/login` → `{access_token, user}` (JSON body `{email, password}`)
- `GET  /users/me`
- `GET  /profile` · `PUT /profile` (member onboarding/edit)

Member core flow
- `GET  /discovery` — swipe deck (excludes self, already-liked, blocked, matched)
- `POST /likes` — `{to_user_id, kind}`; a mutual `like` returns `{matched, match_id}`
- `GET  /matches` · `GET /matches/{id}` · `POST /matches/{id}/unmatch`
- `POST /reports` · `POST /blocks` (blocking revokes any match with that user)

Moderator (`/moderation/*`)
- `GET  /moderation/reports?status=` — report queue
- `GET  /moderation/members/{id}` — profile + context
- `PATCH /moderation/reports/{id}` — set status (incl. `escalated`)
- `POST /moderation/members/{id}/warn` · `.../suspend`
- `GET  /moderation/photos/pending` — photo-review queue

Support (`/support/*`)
- `GET  /support/queue` — reports in `reviewing`/`escalated`
- `GET  /support/accounts/{id}` — limited account view

Admin (`/admin/*`)
- `GET  /admin/settings` · `GET /admin/staff` · `PATCH /admin/staff/{id}/role` · `GET /admin/audit`

Chat (`/chat/*`, CometChat — any authenticated role)
- `GET  /chat/config` — client-safe `{app_id, region, configured}` (no secrets)
- `POST /chat/token` — provisions the caller's CometChat user (with role) and mints a
  per-user auth token; UID is derived from the session, never the request body

Meta: `GET /` (demo logins) · `GET /health` · interactive docs at `/docs`.

## Demo logins

Seeded on startup. Shared password: **`Passw0rd!`** (override via `DEMO_PASSWORD`).
Shown by `GET /`.

| Role | Email |
|------|-------|
| member | `member@demo.dev` (Ava — 4 matches) |
| moderator | `moderator@demo.dev` |
| support | `support@demo.dev` |
| admin | `admin@demo.dev` |

Plus ~28 more accounts to reach **32 users** across all roles.

## Seed dataset (no empty states)

Deterministic (fixed ids, no randomness), rebuilt on each boot:
- **32 users** — 24 members + 3 moderators + 3 support + 2 admin.
- **24 profiles**, **26 matches**, plus likes, **12 reports** (mixed statuses),
  **6 blocks** (which deactivate the overlapping matches), and an audit trail —
  so every list/detail/role view is populated.

### No people-photos (by design)

Per the product spec, **users/profiles carry NO avatar/portrait image**. Every
`Profile.photos` is `[]` and the avatar field is empty; clients fall back to
name-derived **initials**. A dating profile photo is inherently a portrait of a
person, which is exactly what the "no stock portraits of strangers" rule forbids —
so the field exists for Phase-B/user-upload use but ships empty. (There are no
non-person domain entities to attach subject-matched placeholder images to.)

## Configuration

Env-based (`app/config.py`, `pydantic-settings`). Copy `.env.example` → `.env`.
No secrets are hard-coded; `JWT_SECRET` defaults to a dev-only placeholder and
**must** be overridden in production.

## Run locally

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
# → http://127.0.0.1:8000  (docs at /docs)
```

> Note: pinned `pydantic-core` ships wheels up to Python 3.13. On a host running
> 3.14 use the Docker image (Python 3.12) or a 3.11–3.13 venv.

## Run with Docker

```bash
docker build -t dating-backend .
docker run --rm -p 8000:8000 dating-backend
curl localhost:8000/health
```

## Verify (build gate)

`verify.sh` byte-compiles the app and runs `docker build` (the build gate for this
target), exiting non-zero on any failure:

```bash
./verify.sh
```

## CometChat integration (Phase B)

The backend is the **server-side half** of the CometChat integration (`app/cometchat.py`).
It talks to the CometChat **Chat REST API v3** using the `COMETCHAT_REST_API_KEY`
(fullAccess, server-only); clients only ever get `app_id` + `region` + a per-user
**auth token** from `POST /chat/token`. Every call is **best-effort** — if CometChat is
unconfigured or unreachable the core dating API is unaffected and the local DB stays the
source of truth.

- **User + role mapping.** Each app user maps to a CometChat user with `uid = <user.id>`,
  carrying the RBAC role both as the CometChat `role` field and in `metadata`/`tags`. The
  four roles are provisioned in CometChat (idempotent). Provisioning + token minting
  happen lazily on `POST /chat/token`.
- **1:1 gating (chat + calling).** A conversation/call is only surfaced by clients on an
  **active Match** (`chat_unlocked`). On **unmatch** (`/matches/{id}/unmatch`) or **block**
  (`/blocks`) the pair is **blocked in CometChat both directions** — killing messages *and*
  calls (an in-flight/next call can't start). A later **re-match** (`/likes`) unblocks them.
- **Report-escalation group (group chat + group voice/video).** Setting a report to
  `escalated` (`PATCH /moderation/reports/{id}`) opens a **private, staff-only** CometChat
  group `report-<id>` (moderators + support + admins; **never** the reported member or
  reporter). Resolving/dismissing deletes the group. Escalation creates no member↔member
  conversation.
- **"Chats" entry for every role.** `POST /chat/token` is available to all roles, so each
  role's dashboard can open the conversation inbox in one tap (frontend clients — web /
  mobile — live in sibling components).

> Client call-teardown (dismissing a dead call screen on the callee side and releasing the
> local call session) is a **client-SDK** responsibility handled in the web/mobile
> components; the backend has no call UI or session to tear down.
