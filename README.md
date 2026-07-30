# Dating app

Matches chat and video-date after a mutual like. Next.js web app plus a single React Native (Expo) app for Android and iOS.

> **Branches.** `main` is the Phase A baseline (**without** CometChat).
> `feature/cometchat-integration` layers CometChat (chat, calling) on top. The two are
> kept as a permanent before/after comparison and are never merged.

## Stack

| Layer | Technology |
|-------|-----------|
| Backend | python · fastapi |
| web | typescript · nextjs |
| android/ios | typescript · react-native |
| Real-time (Phase B) | CometChat — chat, calling |

## Roles (RBAC)

member, moderator, support, admin

Demo accounts share the password `Password123!`.

## Run

Each client folder ships a `verify.sh` (native build gate) or a `Dockerfile`
(web/backend). Build the backend first, then the clients.

## Components

- **backend** (docker)
- **web** (docker)
- **android-ios** (native)

---
_Repo: ArnavKataria-CometChat/cc-review-dating · generated for the cometchat-skills review batch._
