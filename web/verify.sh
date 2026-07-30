#!/usr/bin/env bash
# Build/verify gate for the web component.
# The frontend build gate for THIS target is `docker build` (per spec).
# Also runs a TypeScript type-check up front for a fast, clear failure.
# Exits non-zero on any failure.
set -euo pipefail

cd "$(dirname "$0")"

echo "==> [1/2] TypeScript type-check (tsc --noEmit)"
if [ ! -d node_modules ]; then
  echo "    installing dependencies (npm ci)…"
  if [ -f package-lock.json ]; then npm ci; else npm install; fi
fi
npm run typecheck

echo "==> [2/2] docker build (production image)"
docker build -t dating-web:verify .

echo "OK: web verified (type-check + docker build)."
