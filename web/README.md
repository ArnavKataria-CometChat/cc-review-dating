# Kindred — Dating App (Web client)

Next.js (App Router, TypeScript) web client for the Kindred dating app. Members
discover and like each other; a **mutual like creates a match**; moderators keep
it safe; support helps; admins own the platform.

> **Phase B — CometChat integrated.** Chat + voice/video calling are wired via
> the CometChat React UI Kit v6. A one-tap **"Chats"** tab lives on every role's
> dashboard nav and opens a conversation inbox: members see their mutual-match
> **1:1** threads (chat + voice/video "video date"); moderator/support/admin see
> the staff-only report-escalation **groups** (group chat + group voice/video).
> The client holds **no CometChat secrets** — the backend mints a per-user auth
> token (see [Backend contract](#backend-contract-what-this-client-expects)).

Part of a monorepo. This folder is the **web** client. It talks to the FastAPI
backend in [`../backend`](../backend) over REST. Every user has a stable
server-side id + role (JWT), which the backend maps 1:1 to CometChat users.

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

### Primary navigation (the Chats tab)

The signed-in shell (`src/components/AppShell.tsx`) renders a **bottom nav**
(mobile) and **side nav** (desktop) from a per-role config
(`src/components/nav-config.ts`). **Every role** has a **"Chats"** entry pointing
at `/chats` — same label, icon, and destination, one tap from the dashboard.
CometChat scopes each user's conversations for us, so the single inbox shows a
member their 1:1 match threads and shows staff their report-escalation groups.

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

# CometChat (Phase B) — the client never sees the REST API key
GET  /chat/config            → { app_id, region, configured }
POST /chat/token             → { uid, auth_token, app_id, region }
```

`POST /chat/token` provisions the caller's CometChat user (with RBAC role) and
mints a per-user **auth token**; the UID is derived from the JWT server-side, so
a caller can only ever mint a token for themselves. The client inits the UI Kit +
Calls SDK with the returned `app_id`/`region` and logs in via
`loginWithAuthToken(auth_token)` — no App ID/Region/key ever ships in the bundle.
If CometChat is unconfigured, `POST /chat/token` returns **503** and the client
degrades gracefully (the Chats inbox shows a "not configured" notice; every other
screen is unaffected). Types mirror `../backend/app/schemas.py` in
`src/lib/types.ts`.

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
    chats/                # Chats inbox route (every role) — dynamic, client-only
    matches/              # member: list + [id] detail (chat/call deep-link)
    profile/              # member: profile edit
    moderation/           # moderator: queue, members/[id], photos
    support/              # support: help queue + account lookup
    admin/                # admin: overview, staff, audit
  components/             # AppShell, RequireRole, Avatar, Modal, ui, nav-config
  lib/
    api.ts, auth-context.tsx, types.ts
    cometchat/            # Phase B — the whole CometChat integration
      CometChatGate.tsx   #   auth-gated, SSR-safe (ssr:false) mount in layout
      provider.tsx        #   init chat+calls SDK, login via backend token, ctx
      CallManager.tsx     #   app-wide IncomingCall + callee-side call teardown
      ChatInbox.tsx       #   conversation list + 1:1/group thread + call buttons
      errors.ts           #   pretty-print CometChat exceptions
```

## CometChat integration (Phase B)

- **Chats tab** — `/chats`, in **every** role's nav (`nav-config.ts`). One tap to
  a `CometChatConversations` inbox + message thread. The kit scopes conversations
  per user, so one surface serves both **1:1** (member matches) and **group**
  (staff escalations) conversations.
- **Calling** — voice + video call buttons sit on **both** the 1:1 and the group
  thread header (`CometChatCallButtons` via the header's `auxiliaryButtonView`).
  `CometChatIncomingCall` is mounted app-wide (`CallManager`) so a "video date"
  rings on any screen.
- **Call teardown** — `CallManager` registers an explicit callee-side teardown
  (Chat SDK `onCallEndedMessageReceived` + kit `ccCallEnded`/`ccCallRejected`)
  that calls `CometChatCalls.leaveSession()` + `CometChat.clearActiveCall()`, so
  when the remote party ends a call the callee's session is released and the next
  call connects instead of returning "busy".
- **Match gating** — the match detail's Message / voice·video buttons deep-link to
  `/chats?uid=<other_user_id>` only when `match.chat_unlocked`. A block/unmatch
  flips the backend gate off **and** blocks the CometChat pair, so a revoked pair
  can neither message nor call.
- **Auth** — production token flow only; the client never holds a REST key or
  Auth Key (see the backend contract above).
