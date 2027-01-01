#!/usr/bin/env bash
# Builds LocalhostPartyGames.zip, then unpacks it and checks that it runs without npm install.
set -euo pipefail
cd "$(dirname "$0")/.."
npm run build
work=$(mktemp -d)
trap 'kill "${pid:-}" 2>/dev/null || true; rm -rf "$work"' EXIT
app="$work/LocalhostPartyGames"
mkdir "$app"
cp -R dist server licenses package.json README.md CLAUDE.md CHANGELOG.md CREDITS.md LICENSE SECURITY.md \
  docs "Start party.command" start-windows.bat "$app"
rm -f LocalhostPartyGames.zip
(cd "$work" && zip -qr app.zip LocalhostPartyGames)
mkdir "$work/test"
(cd "$work/test" && unzip -q ../app.zip)
node "$work/test/LocalhostPartyGames/server/index.ts" --no-open >"$work/log" 2>&1 &
pid=$!
for _ in $(seq 20); do
  url=$(sed -n 's/.*\(http:\/\/localhost:[0-9]*\).*/\1/p' "$work/log")
  [ -n "$url" ] && break
  sleep 0.5
done
[ -n "$url" ] || { cat "$work/log"; exit 1; }
for path in / /phone /img/jan1.webp /api/address $(curl -s "$url/" | grep -o '/assets/[^"]*'); do
  curl -sf -o /dev/null "$url$path" || { echo "FAIL $path"; exit 1; }
  echo "ok   $path"
done
mv "$work/app.zip" LocalhostPartyGames.zip
echo "LocalhostPartyGames.zip is ready"
