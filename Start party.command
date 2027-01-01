#!/bin/bash
# Double-click on a Mac, or run ./"Start party.command" in a terminal.
cd "$(dirname "$0")" || exit 1
# Finder does not load the shell profile, so add the usual places for Node.
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! node -e 'process.exit(parseInt(process.versions.node) >= 24 ? 0 : 1)' 2>/dev/null; then
  echo "Install Node.js 24 or later from https://nodejs.org, then try again."
  exit 1
fi
if [ ! -f dist/index.html ]; then npm ci && npm run build || exit 1; fi
exec node server/index.ts
