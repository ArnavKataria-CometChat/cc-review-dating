# Dating App — Backend (Phase A baseline)

FastAPI backend for a dating app. Members discover and like each other; a **mutual
like creates a Match**; moderators keep it safe; support helps; admins own the
platform. This is the **Phase A baseline — no chat/calling**. The seams that Phase B
(CometChat 1:1 chat + calling, gated on a match) will build on are left in place but
unimplemented (see [Phase B seams](#phase-b-seams)).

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

## Phase B seams

Left unbuilt on purpose (no chat/SDK code in Phase A):

- **Match gating.** `app/services.py::chat_unlocked(a, b)` is the single gate: a
  conversation/call may exist **only** for an **active match between two members**
  who have not blocked each other. `MatchOut.chat_unlocked` already exposes it to
  clients. `revoke_match_between` (called on block/unmatch) flips a match inactive
  so Phase B chat + calling tear down with it.
- **Report escalation.** `ReportStatus.escalated` marks a report whose staff-only
  review group (moderator + support + admin — **never members**) Phase B will open;
  resolving/dismissing closes it.
- **CometChat env.** `COMETCHAT_*` placeholders already read from the environment;
  unused in Phase A.
- **Extensible nav.** The API is grouped so a "Chats" entry slots into the member
  dashboard in Phase B without reshaping existing routes.
