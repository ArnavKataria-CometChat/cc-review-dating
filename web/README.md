# Kindred — Dating App (Web client, Phase A baseline)

Next.js (App Router, TypeScript) web client for the Kindred dating app. Members
discover and like each other; a **mutual like creates a match**; moderators keep
it safe; support helps; admins own the platform.

> **Phase A baseline — no chat/calling.** There is no CometChat, no chat SDK, and
> no websocket scaffolding here. The screens that Phase B will extend (a "Chats"
> nav tab, and the message/call buttons on a match) are present as **disabled
> seams** so the feature drops in without reshaping the app.

Part of a monorepo. This folder is the **web** client. It talks to the FastAPI
backend in [`../backend`](../backend) over REST. Every user has a stable
server-side id + role (JWT), which Phase B maps 1:1 to CometChat users.

## Stack

- **Next.js 15** (App Router) · **React 19** · **TypeScript** (strict).
- No UI framework / CSS host — a small self-contained design system in
  `src/app/globals.css`. No external image/font hosts (initials-only avatars).
- Auth: backend-issued **JWT bearer** token kept in `localStorage`, hydrated via
  `GET /users/me`. Client-side route guards mirror the backend's role checks.
- Production image via **standalone** Next output (small, non-root).

## Roles & screens (RBAC)

Every screen is guarded by `RequireRole` and every API call is enforced by the
backend. Signing in routes each role to its own home:

| Role | Home | Screens |
|------|------|---------|
| `member` | `/discovery` | Discover (swipe deck) · Matches · Match detail (report/block/unmatch + Phase-B chat seam) · Profile edit |
| `moderator` | `/moderation` | Report queue (filterable) · Member detail (warn/suspend, set report status incl. **escalate**) · Photo review |
| `support` | `/support` | Help queue (reviewing/escalated) · limited account lookup |
| `admin` | `/admin` | Overview (stats/settings) · Staff management (change roles) · Audit log |

`admin` implicitly satisfies the moderator/support guards (matches the backend).

### Primary navigation (extensible for Phase B)

The signed-in shell (`src/components/AppShell.tsx`) renders a **bottom nav**
(mobile) and **side nav** (desktop) from a per-role config
(`src/components/nav-config.ts`). The member nav reserves a **"Chats"** slot —
rendered but disabled with a `SOON` marker — so the Phase-B CometChat tab becomes
a one-tap entry with no restructuring. Staff navs reserve an **"Escalations"**
slot for the per-report staff-only review group.

### No people-photos (by design)

Per the product spec, **no avatar/portrait images anywhere** — not on demo login
cards, headers, decks, or staff lists. `src/components/Avatar.tsx` renders
**name-derived initials** on a deterministic color; there is intentionally no
image `src` prop. (Entity media would use subject-matched placeholders, but a
dating app's only "entities" are people, so there are no images to show.)

## Backend contract (what this client expects)

Base URL from `NEXT_PUBLIC_API_BASE_URL` (default `http://localhost:8000`). All
calls go through `src/lib/api.ts`. Endpoints consumed:

```
POST /auth/login            → { access_token, token_type, user }
GET  /users/me              → { id, role, name, email, status, profile }
GET  /profile · PUT /profile
GET  /discovery?limit=      → DiscoveryCard[]
POST /likes                 → { recorded, matched, match_id }   (mutual like ⇒ match)
GET  /matches · GET /matches/{id} · POST /matches/{id}/unmatch
POST /reports · POST /blocks
GET  /moderation/reports?status= · GET /moderation/members/{id}
PATCH /moderation/reports/{id} · POST /moderation/members/{id}/warn|suspend
GET  /moderation/photos/pending
GET  /support/queue · GET /support/accounts/{id}
GET  /admin/settings · GET /admin/staff · PATCH /admin/staff/{id}/role?role=
GET  /admin/audit
GET  /                       → demo logins + shared password (shown on /login)
```

Types mirror `../backend/app/schemas.py` in `src/lib/types.ts`.

## Demo logins

The `/login` screen loads the demo accounts + shared password from the backend's
`GET /` and shows a **one-tap sign-in card per role**. Shared password
(`Passw0rd!` by default). The backend seeds **32 users** and a rich relational
dataset (26 matches, 12 reports, blocks, audit trail) on startup — so every
screen is populated on first run.

## Configuration

Copy `.env.example` → `.env.local` and set the API base URL. `NEXT_PUBLIC_*` vars
are inlined into the browser bundle, so this file holds **no secrets** — all real
secrets (JWT key, Phase-B CometChat credentials) live in the backend.

```bash
cp .env.example .env.local
# NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
```

## Run locally

Start the backend first (see `../backend/README.md`), then:

```bash
npm install
npm run dev        # → http://localhost:3000  (redirects to /login)
```

Other scripts: `npm run build` · `npm start` (prod) · `npm run typecheck`.

## Run with Docker

The build gate for this component is `docker build`. The image serves the
production Next.js server on port 3000.

```bash
docker build -t dating-web .
# Point the browser bundle at your API (inlined at build time):
#   docker build --build-arg NEXT_PUBLIC_API_BASE_URL=http://localhost:8000 -t dating-web .
docker run --rm -p 3000:3000 dating-web
# → http://localhost:3000
```

> The API base URL is baked into the browser bundle at **build** time. To target
> a different backend, rebuild with `--build-arg NEXT_PUBLIC_API_BASE_URL=…`.

## Verify (build gate)

`./verify.sh` runs a TypeScript type-check and then `docker build`, exiting
non-zero on any failure:

```bash
./verify.sh
```

## Project layout

```
src/
  app/
    layout.tsx            # AuthProvider + global styles
    page.tsx              # role-aware landing redirect
    login/page.tsx        # login + one-tap demo cards
    discovery/            # member: swipe deck
    matches/              # member: list + [id] detail (+ Phase-B chat seam)
    profile/              # member: profile edit
    moderation/           # moderator: queue, members/[id], photos
    support/              # support: help queue + account lookup
    admin/                # admin: overview, staff, audit
  components/             # AppShell, RequireRole, Avatar, Modal, ui, nav-config
  lib/                    # api client, auth context, types
```

## Phase B seams (left unbuilt on purpose)

- **`/chats` nav tab** — reserved, disabled `SOON` entry in the member nav.
- **Match detail** — Message / Call / Video buttons rendered but disabled, gated
  on `match.chat_unlocked` (the backend's single match+block gate). A block or
  unmatch flips `active`/`chat_unlocked` off, so Phase B chat + calling tear down
  with it.
- **Escalations** — moderator/support navs reserve an "Escalations" slot for the
  per-report staff-only (moderator + support + admin, never members) review
  group; escalating a report in member detail surfaces the Phase-B note.
