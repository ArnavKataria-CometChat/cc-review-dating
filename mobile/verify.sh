#!/usr/bin/env bash
#
# Build gate for the Sparkmatch mobile app (React Native / Expo, android + ios).
#
# For an Expo *managed* target the native build gate is:
#   1. TypeScript type-check   ->  tsc --noEmit (project code only)
#   2. Native prebuild          ->  npx expo prebuild   (generates android/ + ios/
#                                   native projects from app.json + config plugins)
#
# Phase B note (CometChat): the @cometchat/chat-uikit-react-native UI Kit ships
# raw, uncompiled .tsx and points its "types" at that source, so a plain
# `tsc --noEmit` compiles the kit's own files and reports dozens of kit-internal
# errors that are NOT ours. The gate therefore passes when there are no type
# errors OUTSIDE node_modules. (See cometchat-native-expo-patterns §7.)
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

echo "==> [2/3] Type-checking (tsc --noEmit; kit-internal node_modules noise ignored)"
# Capture tsc output without aborting the script (kit-internal errors make tsc
# exit non-zero). Fail only on errors in OUR code (outside node_modules).
tsc_out="$(npx tsc --noEmit 2>&1 || true)"
app_errors="$(printf '%s\n' "$tsc_out" | grep -E 'error TS' | grep -v 'node_modules/' || true)"
if [ -n "$app_errors" ]; then
  echo "$app_errors"
  echo "❌ verify.sh failed: type errors in project code."
  exit 1
fi
echo "    type-check clean (no errors outside node_modules)"

echo "==> [3/3] Native prebuild (npx expo prebuild)"
# --clean regenerates from scratch; --no-install skips npm/pod install so the gate
# is deterministic and offline-friendly (native project *generation* is what we gate).
npx expo prebuild --clean --no-install --platform all

echo ""
echo "✅ verify.sh passed: type-check + expo prebuild (android + ios) succeeded."
