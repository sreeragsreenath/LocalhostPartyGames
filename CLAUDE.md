# LocalhostPartyGames: instructions for Claude

Team party games. A laptop shows the TV page, and phones on the same Wi-Fi join by QR code. There are no dependencies and no build step.

## Set up and run

1. Mac or Linux: run `perl server.pl` in the background from the repository root. Windows: run `start-windows.bat`.
2. Read the TV and phone addresses from its output. On a Mac or Windows it opens the TV page itself. On Linux, tell the user to open the TV address.
3. Tell the user both addresses, that the server stops when this session or window closes, and that the laptop must stay awake.

- Before starting, check whether it is already running (`lsof -nP -iTCP:8026-8036 -sTCP:LISTEN`). Do not start a second copy during a game.
- Keep only one TV page open per server. A second one takes phone messages away from the first.
- Set `PARTY_TEST=1` to start without opening a browser tab.
- If the Wi-Fi changes, restart the server: the phone address is worked out once, at startup. Then refresh the TV page.

## Update

1. Run `git status`. If there are local changes, show them and ask before doing anything with them.
2. Run `git pull --ff-only`.
3. Refresh the TV and phone pages. Restart the server only if `server.pl` or `server.ps1` changed.
4. If the folder came from a zip, it has no Git history. Download the latest release into a new folder instead.

Players and scores are kept in the TV browser's local storage, so they survive an update on the same address and port. Never clear them or press **Reset everything** unless the user asks.

## Files

- `server.pl` (Mac, Linux) and `server.ps1` (Windows): the same server twice. Keep their behavior identical.
- `web/index.html`: the TV page, with all games, questions, styles and scoring.
- `web/phone.html`: the phone page for joining, selfies, voting and secret cards.
- `web/qrcode.js`: third-party QR library. Do not edit it.
- `web/img`, `web/ph`, `web/fx`: quiz pictures, photos and artwork.

## How it works

- `POST /h` (laptop only): the TV page sends state for the phones and collects their messages.
- `POST /p?id=<phone>`: a phone sends a message and gets its state back.
- `GET /phone`, or any page request from another device: the phone page. `GET /ip`: the phone address.
- The TV page saves to `party26`, `party26ph` and `party26adm` in local storage.
- On a TV-shaped screen, sizes use `--u`, and `fit()` shrinks the content until nothing scrolls.

## Check a change

- Run `tests/smoke.sh perl server.pl`. It picks a free port, so it is safe during a game.
- Run `node tests/browser.mjs` (Node 22+ and Chrome). It plays through joining, teams, voting, scores and reset, and checks the TV layout. Add `--screenshots` to refresh the README pictures in `docs/`.
- Look at the TV page at 1920x1080 and 1280x720, and the phone page at phone width.
- Escape anything typed by a player with `esc()` before putting it in HTML.
- Add new pictures to `CREDITS.md`, and to `CRED` in `web/index.html` if they are photos.
- To release, update `CHANGELOG.md` and push a `v*` tag. GitHub Actions builds the zip.
