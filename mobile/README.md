# Sparkmatch — Mobile (Phase A baseline)

The **React Native (Expo)** client for the Sparkmatch dating app — one codebase that
ships to **Android and iOS**. Members build a profile, swipe through a discovery deck,
and match on a mutual like; moderators keep it safe; support assists; admins own the
platform.

> **Phase A baseline — no chat/calling and no CometChat.** Messaging + voice/video
> "video dates" are deliberately left as **seams** (clearly marked in the code) for
> Phase B. See [Phase B seams](#phase-b-seams).

Part of a monorepo. This folder is the **android-ios** client. It consumes the
**FastAPI backend** in [`../backend`](../backend) over REST. Every user has a stable
server-side `id` + `role`, which Phase B maps 1:1 to CometChat users.

---

## Stack

- **Expo SDK 57**, React Native 0.86, React 19, **TypeScript** (strict).
- **React Navigation** (native-stack + bottom-tabs) — role-selected navigators.
- **AsyncStorage** for JWT session persistence.
- No chat SDKs, no websockets, no CometChat (Phase A constraint).

## Project layout

```
mobile/
├── App.tsx                     # providers (SafeArea, Auth) + RootNavigator
├── app.json                    # Expo config (name, ids, extra.apiUrl)
├── verify.sh                   # build gate: tsc --noEmit + expo prebuild (android+ios)
├── .env.example                # EXPO_PUBLIC_API_URL (no secrets committed)
└── src/
    ├── config.ts               # resolves backend base URL (env → app.json → platform default)
    ├── theme.ts                # design tokens + initials/avatar-color helpers
    ├── api/
    │   ├── types.ts            # TS mirror of backend Pydantic schemas
    │   └── client.ts           # typed fetch client (one method per endpoint)
    ├── auth/AuthContext.tsx    # session state, login/logout, token rehydration
    ├── hooks/useAsync.ts       # tiny data-fetch hook (loading/error/reload-on-focus)
    ├── components/             # Avatar (initials-only), ui primitives, modals
    ├── navigation/             # param lists + role navigators (member/mod/support/admin)
    └── screens/                # Login + per-role screens
```

## RBAC (client half)

The signed-in user's server role (from `GET /users/me`) selects which navigator
mounts — see `src/navigation/RootNavigator.tsx`:

| Role | Navigation | Screens |
|------|-----------|---------|
| **member** | bottom tabs | Discover (swipe) · Matches → Match detail · Profile → Edit |
| **moderator** | stack | Report queue (filterable) → Member detail (warn/suspend, set report status) · Photo review |
| **support** | stack | Help queue (reviewing/escalated) → limited Account view |
| **admin** | stack | Settings/stats · Staff & roles (promote/demote) · Audit log |

The client only *routes* by role — **the backend independently guards every route**,
so a tampered client still cannot reach data outside its role.

## No people-photos (by design)

There are **no avatar images anywhere** — not on demo login cards, headers, lists, or
detail screens. `Avatar` renders name-derived **initials** on a deterministic colored
disc and has no image prop. This matches the backend (every `Profile.photos` ships
empty) and the product rule against putting stock portraits of strangers on demo
accounts. The moderator "Photo review" queue therefore shows an explanatory empty
state until real user uploads ship.

---

## REST contract (expected from `../backend`)

Base URL from `EXPO_PUBLIC_API_URL` (see `.env.example`). All authed calls send
`Authorization: Bearer <jwt>`.

| Method & path | Role | Purpose |
|---|---|---|
| `POST /auth/login` | public | `{email,password}` → `{access_token, user}` |
| `GET /users/me` | any | current user + profile |
| `GET /` | public | demo logins + shared password (shown on Login) |
| `GET /profile` · `PUT /profile` | member | own profile view/edit |
| `GET /discovery?limit=` | member | swipe deck (excludes self/liked/blocked/matched) |
| `POST /likes` | member | `{to_user_id,kind}` → `{recorded,matched,match_id}` |
| `GET /matches` · `GET /matches/{id}` | member | matches list/detail (`chat_unlocked` flag) |
| `POST /matches/{id}/unmatch` | member | revoke match (Phase B: tears down chat/calls) |
| `POST /reports` · `POST /blocks` | member | safety; a block revokes the match |
| `GET /moderation/reports?status=` | moderator | report queue |
| `GET /moderation/members/{id}` | moderator | member detail + context |
| `PATCH /moderation/reports/{id}` | moderator | set status (incl. `escalated`) |
| `POST /moderation/members/{id}/warn` · `/suspend` | moderator | member actions |
| `GET /moderation/photos/pending` | moderator | photo-review queue |
| `GET /support/queue` | support | reviewing/escalated reports |
| `GET /support/accounts/{id}` | support | limited account view |
| `GET /admin/settings` · `/staff` · `/audit` | admin | platform overview |
| `PATCH /admin/staff/{id}/role?role=` | admin | promote/demote staff |

Types live in `src/api/types.ts`; the callable surface is `src/api/client.ts`.

## Demo logins

Fetched live from `GET /` and rendered as one-tap cards on the Login screen. Shared
password comes from the backend (`Passw0rd!` by default). Well-known accounts:

| Role | Email |
|------|-------|
| member | `member@demo.dev` |
| moderator | `moderator@demo.dev` |
| support | `support@demo.dev` |
| admin | `admin@demo.dev` |

The backend seeds **32 users** and 20+ of every entity, so every screen is populated.

---

## Run locally

**1. Start the backend** (separate terminal, see `../backend/README.md`):

```bash
cd ../backend && uvicorn app.main:app --reload   # → http://127.0.0.1:8000
```

**2. Configure and start the app:**

```bash
cp .env.example .env         # optional; edit EXPO_PUBLIC_API_URL if needed
npm install
npx expo start               # then press "a" (Android) or "i" (iOS)
```

Host cheat-sheet (backend at `:8000`): iOS simulator → `localhost`, Android emulator →
`10.0.2.2`, physical device → your machine's LAN IP. If unset, `src/config.ts` picks a
platform-aware default automatically.

## Verify (build gate)

```bash
./verify.sh
```

Runs, exiting non-zero on any failure:

1. `tsc --noEmit` — TypeScript type-check.
2. `npx expo prebuild --clean --no-install --platform all` — generates the native
   Android + iOS projects from `app.json` (the managed-Expo native build gate).

## Configuration

Env-based; no secrets in source. `EXPO_PUBLIC_API_URL` (env) → `expo.extra.apiUrl`
(app.json) → platform-aware localhost default. There are **no** CometChat keys in
Phase A — the frontend will authenticate to CometChat with a **backend-issued token**
in Phase B (secrets stay server-side).

---

## Phase B seams

Left unbuilt on purpose (no chat/SDK code in Phase A):

- **Extensible primary nav.** The member bottom-tab bar in
  `src/navigation/MemberNavigator.tsx` has a marked insertion point — adding a
  one-tap **Chats** tab is a single `<Tab.Screen>` registration.
- **Match-gated conversation.** `MatchDetailScreen` surfaces the chat + **video date**
  call buttons, disabled and gated on the backend's `chat_unlocked` flag (active mutual
  match, neither side blocked). Unmatch/block already revoke it server-side.
- **Report escalation → staff group.** Setting a report to `escalated` (moderator
  member-detail screen) is the trigger for Phase B's **staff-only** review group
  (moderator + support + admin — never members).
- **CometChat auth.** No keys client-side; Phase B fetches a backend-issued token.
