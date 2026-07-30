#!/usr/bin/env bash
# Build/verify gate for the backend component.
# Frontend build gate for THIS target is `docker build`. Exits non-zero on any failure.
set -euo pipefail

cd "$(dirname "$0")"

echo "==> [1/2] Python byte-compile (syntax check)"
if command -v python3 >/dev/null 2>&1; then
  PY=python3
elif command -v python >/dev/null 2>&1; then
  PY=python
else
  echo "python not found on host; relying on docker build stage for compile check."
  PY=""
fi
if [ -n "$PY" ]; then
  "$PY" -m compileall -q app
fi

echo "==> [2/2] docker build"
docker build -t dating-backend:verify .

echo "OK: backend verified (compile + docker build)."
