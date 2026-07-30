#!/usr/bin/env bash
#
# Build gate for the Sparkmatch mobile app (React Native / Expo, android + ios).
#
# For an Expo *managed* target the native build gate is:
#   1. TypeScript type-check   ->  tsc --noEmit
#   2. Native prebuild          ->  npx expo prebuild   (generates android/ + ios/
#                                   native projects from app.json + config plugins)
#
# Any failure exits non-zero. Prebuild output (android/, ios/) is gitignored.
set -euo pipefail

cd "$(dirname "$0")"

echo "==> [1/3] Installing dependencies (if needed)"
if [ ! -d node_modules ]; then
  npm ci
else
  echo "    node_modules present — skipping install"
fi

echo "==> [2/3] Type-checking (tsc --noEmit)"
npx tsc --noEmit

echo "==> [3/3] Native prebuild (npx expo prebuild)"
# --clean regenerates from scratch; --no-install skips npm/pod install so the gate
# is deterministic and offline-friendly (native project *generation* is what we gate).
npx expo prebuild --clean --no-install --platform all

echo ""
echo "✅ verify.sh passed: type-check + expo prebuild (android + ios) succeeded."
