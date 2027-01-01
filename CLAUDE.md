# NYE Party Games: instructions for Claude

Team party games. A laptop shows the TV page, and phones on the same Wi-Fi join by QR code. Written in TypeScript: a Node.js server with no runtime dependencies, and pages built with Vite.

## Set up and run

1. Check that `node --version` is 24 or later. If not, ask the user to install it from https://nodejs.org, or to let you do it.
2. If `dist/index.html` is missing, run `npm ci` and `npm run build`. A release zip is already built.
3. Run `npm start` in the background. It opens the TV page and prints the addresses. Add `-- --no-open` to keep the browser closed.
4. Tell the user both addresses, that the server stops when this session or window closes, and that the laptop must stay awake.

- Before starting, check whether it is already running on ports 8026 to 8036. Do not start a second copy during a game.
- Keep only one TV page open per server. A second one takes phone messages away from the first.
- If the Wi-Fi changes, nothing needs a restart. The TV page shows the new address within 10 seconds.

## Update

1. Run `git status`. If there are local changes, show them and ask before doing anything with them.
2. Run `git pull --ff-only`, `npm ci` and `npm run build`.
3. Restart the server, then have the user refresh the TV and phone pages.
4. If the folder came from a zip, it has no Git history. Download the latest release into a new folder instead.

Players and scores are kept in the TV browser's local storage, so they survive an update on the same port. Never clear them or press **Reset everything** unless the user asks.

## Commands

- `npm run check`: style, types, unit tests and build
- `npm run test:e2e`: plays the games in Chrome, with simulated phones. Build first. It uses free ports, so it is safe during a game.
- `npm run screenshots`: the same, and refreshes the pictures in `docs/`
- `npm run package`: builds and checks the release zip
- `npm run format`: fixes style

## Files

- `server/app.ts`: pages and messages. `server/index.ts`: ports, addresses and opening the browser.
- `web/src/shared/protocol.ts`: every message between phones, server and TV. Start here.
- `web/src/tv/`: the TV page. `state.ts` is what is saved, `runtime.ts` is what is happening now, and `logic.ts` holds rules without a page.
- `web/src/phone/`: the phone page.
- `web/src/data/`: the questions. The first option is always the right one.
- `web/public/`: pictures, served as they are. `logo.svg` is on the TV start page, and `icon.svg` and `touch-icon.png` are the tab and home screen icons. `docs/logo.svg` is the README version.

## How it works

- Twice a second, the TV page posts each phone's state to `/api/host` and gets the phones' messages back. The TV page makes every decision; the server only passes messages on.
- Saved data keeps its old `localhost-party-games` names, so scores survived the rename. Do not change them.
- Each phone posts to `/api/phone?id=...` and gets its state back.
- Other devices can load only the phone page, so keep questions and answers out of `web/src/phone/`.
- On a TV-shaped screen, sizes use `--u`, and `fitScreen()` shrinks the content until nothing scrolls.

## When changing things

- Escape anything a player typed with `esc()` before putting it in HTML.
- Node runs the server files directly, so use only TypeScript syntax that can be erased, and `.ts` in imports.
- Add new photos to `CREDITS` in `web/src/data/photos.ts` and to `CREDITS.md`.
- To release, update `CHANGELOG.md` and the version in `package.json`, then push a matching `v*` tag. GitHub Actions tests it and publishes the zip.
