# NYE Party Games

![NYE Party Games logo: a TV showing a clock at five to midnight, with sparklers for antennas](docs/logo.svg)

[![CI](https://github.com/sreeragsreenath/NYEPartyGames/actions/workflows/ci.yml/badge.svg)](https://github.com/sreeragsreenath/NYEPartyGames/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/code-MIT-blue.svg)](LICENSE)

Team party games for your TV, with everyone's phone as a controller. One laptop runs it on your own Wi-Fi. Players need no account and no app, just a browser.

![The start page on a TV, with a QR code for joining](docs/tv-start.png)

## Games

| Game            | How it works                             |
| --------------- | ---------------------------------------- |
| 2026 quiz       | 12 months, 4 questions each              |
| Name that film  | Three pictures, one film                 |
| Zoomed in       | Guess early for more points              |
| True or fake    | Did this 2026 headline really happen?    |
| Dumb charades   | Act it out in 60 seconds, no talking     |
| Don't say it    | Describe a word without the banned words |
| World tour      | Name the famous place                    |
| Foodie face-off | Name the dish                            |
| Blurry beasts   | Spot the animal as it clears up          |
| Who said it?    | Match the quote to the person            |

| Voting on the TV                                         | Every game in one place                       |
| -------------------------------------------------------- | --------------------------------------------- |
| ![A World tour question on the TV](docs/tv-question.png) | ![The game menu on the TV](docs/tv-games.png) |

| Joining on a phone                                                         | Voting on a phone                                                           |
| -------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| <img src="docs/phone-join.png" alt="The join page on a phone" width="260"> | <img src="docs/phone-vote.png" alt="Answer buttons on a phone" width="260"> |

Any number of people can play. They join, type a name and take a selfie on their phones, and the TV splits them into two teams.

## Install

You need a laptop connected to the TV, phones on the same Wi-Fi, and [Node.js 24 or later](https://nodejs.org) on the laptop.

1. Download `NYEPartyGames.zip` from the [latest release](https://github.com/sreeragsreenath/NYEPartyGames/releases/latest) and unzip it.
2. Start it:
   - **Mac:** open Terminal, type `node` and a space, drag in `index.ts` from the `server` folder, and press Return.
   - **Windows:** double-click `start-windows.bat`. If Windows warns you, choose **More info**, then **Run anyway**. If the firewall asks, allow private networks.
   - **Linux:** run `node server/index.ts` in the folder.

The download is already built, so there is nothing else to install.

### With Git

```bash
git clone https://github.com/sreeragsreenath/NYEPartyGames.git
cd NYEPartyGames
npm ci
npm run build
npm start
```

### With Claude Code

Open the folder in [Claude Code](https://claude.com/claude-code) and say **"Set up and start the party games"**. To update later, say **"Update the party games"**. Claude follows the steps in [CLAUDE.md](CLAUDE.md).

## Show it on the TV

Run the game on the laptop and send the laptop's screen to the TV. An HDMI cable is the most reliable way, with the least delay.

| How                     | Steps                                                                                                                                                                   |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **HDMI cable**          | Connect the laptop to the TV, with a USB-C to HDMI adapter if it has no HDMI port. Pick that HDMI input with the TV remote.                                             |
| **Mac, wireless**       | For an Apple TV or a TV with AirPlay: open **Control Center** in the menu bar, choose **Screen Mirroring**, then your TV.                                               |
| **Windows, wireless**   | For a TV with Miracast: press **Windows + K**, then choose your TV. Some TVs need screen mirroring turned on first.                                                     |
| **Chrome, wireless**    | For a Chromecast or a TV with Google Cast: open the **⋮** menu, choose **Cast, save, and share**, then **Cast**. Pick your TV, and under **Sources** pick **Cast tab**. |

Then fill the TV:

1. Click **Full screen** on the start page or in the game menu. Press **Esc** to leave.
2. If the button does nothing, use the browser's own shortcut: **Control + Command + F** on a Mac, or **F11** on Windows and Linux.
3. If the edges are cut off, set the TV's picture size to **Just Scan**, **Screen Fit** or **16:9**. The name depends on the TV.

- **Mirror the screen instead of extending it**, so the laptop and the TV show the same thing. On Windows, press **Windows + P** and choose **Duplicate**. On a Mac, use **System Settings > Displays**.
- **Sound** should come from the TV. If it doesn't, choose the TV as the sound output on the laptop.
- **Use one game page.** Don't also open the address in the TV's own browser: other devices only get the phone page.
- **Keep the laptop awake.** Plug it in and leave the lid open.

## Play

1. The game opens in the laptop's browser. Press **Full screen**.
2. Everyone scans the QR code, types a name and taps **Join**.
3. Press **Shuffle teams**, then **Let's play**.

Keep the server window open and stop the laptop from sleeping. Open the TV page in only one tab.

- **Reset everything** clears players, teams, scores and used questions. There is no undo.
- **Admin** lets you correct scores. The first password you type becomes the password for that browser.

## Update

- **Zip:** download the latest release into a new folder and start that copy.
- **Git:** run `git pull --ff-only`, `npm ci` and `npm run build`, restart the server, then refresh the TV and phone pages.

Players and scores stay in the TV's browser, so they survive an update.

## If a phone cannot connect

- Use the same Wi-Fi as the laptop, not a guest network.
- Turn off any VPN. If the page still does not load, turn off mobile data.
- Type the address exactly as shown, starting with `http://`.
- If the laptop changed networks, wait a few seconds. The TV shows a new QR code by itself.

## Security

Use this on a network you trust, and do not put it on the internet. See [SECURITY.md](SECURITY.md).

## Built with

TypeScript from end to end: a small [Node.js](https://nodejs.org) server with no runtime dependencies, pages built with [Vite](https://vite.dev), and tests in [Vitest](https://vitest.dev) and [Playwright](https://playwright.dev).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Changes are listed in the [changelog](CHANGELOG.md).

## License

The code is under the [MIT License](LICENSE). Photos and artwork have their own licenses, listed in [CREDITS.md](CREDITS.md).
