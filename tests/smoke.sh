#!/usr/bin/env bash
# Starts a server on a free port and checks its routes.
# Usage: tests/smoke.sh perl server.pl
set -euo pipefail
cd "$(dirname "$0")/.."
log=$(mktemp)
PARTY_TEST=1 "$@" >"$log" 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
port=
for _ in $(seq 60); do
  # Use the port this server printed: 8026 may belong to a game in progress.
  port=$(sed -n 's/.*http:\/\/localhost:\([0-9]*\).*/\1/p' "$log" | head -1)
  [ -n "$port" ] && break
  sleep 0.5
done
[ -n "$port" ] || { echo "Server did not start"; cat "$log"; exit 1; }
base=http://127.0.0.1:$port
check() { if [ "$2" = "$3" ]; then echo "ok   $1"; else echo "FAIL $1: expected '$3', got '$2'"; exit 1; fi; }
code() { curl -s -m 10 --path-as-is -o /dev/null -w '%{http_code}' "$@"; }

check "TV page" "$(code "$base/")" 200
check "phone page" "$(code "$base/phone")" 200
check "picture" "$(code "$base/ph/petra.webp")" 200
check "missing file" "$(code "$base/nope.webp")" 404
check "files outside web are blocked" "$(code "$base/../server.pl")" 404
check "phone message accepted" "$(code -X POST -d '{"n":"Test"}' "$base/p?id=test-1")" 200
check "TV receives it and sends state" "$(curl -s -m 10 -X POST --data-binary $'*\t{"ok":1}' "$base/h")" $'test-1\t{"n":"Test"}'
check "phone receives state" "$(curl -s -m 10 -X POST -d '{}' "$base/p?id=test-2")" '{"ok":1}'
echo "All checks passed"
