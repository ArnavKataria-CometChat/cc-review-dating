# Sparkmatch — Mobile

The **React Native (Expo)** client for the Sparkmatch dating app — one codebase that
ships to **Android and iOS**. Members build a profile, swipe through a discovery deck,
and match on a mutual like; moderators keep it safe; support assists; admins own the
platform.

> **Phase B (CometChat) is integrated.** Matched members get 1:1 chat + voice/video
> "video dates"; escalated reports open a staff-only group with group chat + group
> voice/video. A **Chats** entry lives on every role's dashboard. See
> [Phase B — CometChat](#phase-b--cometchat).

Part of a monorepo. This folder is the **android-ios** client. It consumes the
**FastAPI backend** in [`../backend`](../backend) over REST. Every user has a stable
server-side `id` + `role`, which the backend maps 1:1 to CometChat users.

---

## Stack

- **Expo SDK 57**, React Native 0.86, React 19, **TypeScript** (strict).
- **React Navigation** (native-stack + bottom-tabs) — role-selected navigators.
- **AsyncStorage** for JWT session persistence.
- **CometChat** React Native UI Kit v5 (`@cometchat/chat-uikit-react-native`) +
  Chat SDK + Calls SDK v5 for 1:1 / group chat and voice/video calling.

## Project layout

```
mobile/
├── App.tsx                     # wrapper chain (Gesture/SafeArea/CometChat theme+i18n/Auth) + RootNavigator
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
    ├── cometchat/              # Phase B: CometChat integration
    │   ├── session.ts          # init (UIKit + Calls) + backend-token login/logout
    │   ├── CometChatProvider.tsx  # ready-gate + hosts the call overlays
    │   └── CallSurfaces.tsx    # incoming/outgoing/ongoing overlays + call-teardown
    ├── hooks/useAsync.ts       # tiny data-fetch hook (loading/error/reload-on-focus)
    ├── components/             # Avatar (initials-only), ui primitives, modals
    ├── navigation/             # param lists + role navigators (member/mod/support/admin)
    └── screens/
        ├── chat/               # ChatsScreen (inbox) + ConversationScreen (1:1 + group)
        └── ...                 # Login + per-role screens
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
| `GET /chat/config` | any | `{app_id, region, configured}` — client bootstrap, no secrets |
| `POST /chat/token` | any | `{uid, auth_token, app_id, region}` — per-user CometChat auth token (UID derived server-side) |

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

1. `tsc --noEmit` — TypeScript type-check of **project code**. The CometChat UI Kit
   ships raw `.tsx` and points its `types` at that source, so tsc also reports
   ~37 kit-internal errors from `node_modules`; the gate filters those out and
   fails only on errors in our own code.
2. `npx expo prebuild --clean --no-install --platform all` — generates the native
   Android + iOS projects from `app.json` (the managed-Expo native build gate).

## Configuration

Env-based; no secrets in source. `EXPO_PUBLIC_API_URL` (env) → `expo.extra.apiUrl`
(app.json) → platform-aware localhost default. **No CometChat keys live in the app** —
the client fetches its App ID + region and a per-user auth token from the backend
(secrets stay server-side). See [Phase B — CometChat](#phase-b--cometchat).

---

## Phase B — CometChat

Chat + voice/video calling, wired to honor the dating privacy model. The mobile app
holds **no CometChat secrets**: it bootstraps from the backend
(`GET /chat/config` → App ID + region, `POST /chat/token` → per-user **auth token**),
inits the Chat + Calls SDKs, and logs in with the token. The CometChat Auth Key + REST
API Key never leave the server. The UID is the app user id (`cometchat.uid_for`).

**Where chat lives (one tap from every dashboard):**

| Role | Chats affordance |
|------|------------------|
| **member** | **Chats** bottom tab (💬, beside Discover/Matches/Profile) |
| **moderator / support / admin** | **💬 Chats** button in the dashboard app bar (home screen) |

**Both conversation kinds are built:**

- **1:1 (direct)** — matched member↔member. Opened from the inbox or the
  `MatchDetail` "Message" / "Video date" buttons (gated on `chat_unlocked`). Voice +
  video call buttons render on the thread header.
- **Group** — the staff-only report-escalation group (backend GUID `report-<id>`).
  Group chat + group voice/video from the same thread header. Members are never in it.

**Gating is server-side.** The backend only surfaces a 1:1 conversation while a Match is
active and blocks unmatched/blocked pairs in CometChat (killing chat AND calling both
directions); it owns the staff report groups. The client never decides who may talk.

**Call-teardown frame** (`src/cometchat/CallSurfaces.tsx`). The call overlays
(incoming/outgoing/ongoing) mount at the app root so calls ring on any screen. An
explicit teardown fires on the Chat-SDK `onCallEndedMessageReceived` (the call-status
message that reaches the **callee**) and the UI-Kit `ccCallEnded` event — it dismisses
the call UI on the callee side (not just the ender's) and releases the session
(`CometChatCalls.endSession()` + `CometChat.clearActiveCall()`) so a subsequent call
connects instead of returning "busy".

**Native config.** Camera / microphone / media permissions are declared in `app.json`
(`ios.infoPlist` + `android.permissions`) and applied by `expo prebuild`. Calls need a
custom dev client / prebuild — **not Expo Go**. VoIP push (ring while
backgrounded/terminated) is out of scope here; calling is in-app foreground.
