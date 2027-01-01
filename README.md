# LocalhostPartyGames

[![CI](https://github.com/sreeragsreenath/LocalhostPartyGames/actions/workflows/ci.yml/badge.svg)](https://github.com/sreeragsreenath/LocalhostPartyGames/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/code-MIT-blue.svg)](LICENSE)

Team party games for your TV, with everyone's phone as a controller. One laptop runs it on your own Wi-Fi. There are no accounts, no app to install and no dependencies.

![The start page on a TV, with a QR code for joining](docs/tv-start.png)

## Games

| Game | How it works |
|---|---|
| 2026 quiz | 12 months, 4 questions each |
| Name that film | Three pictures, one film |
| Zoomed in | Guess early for more points |
| True or fake | Did this 2026 headline really happen? |
| Dumb charades | Act it out in 60 seconds, no talking |
| Don't say it | Describe a word without the banned words |
| World tour | Name the famous place |
| Foodie face-off | Name the dish |
| Blurry beasts | Spot the animal as it clears up |
| Who said it? | Match the quote to the person |

| Voting on the TV | Every game in one place |
|---|---|
| ![A World tour question on the TV](docs/tv-question.png) | ![The game menu on the TV](docs/tv-games.png) |

| Joining on a phone | Voting on a phone |
|---|---|
| <img src="docs/phone-join.png" alt="The join page on a phone" width="260"> | <img src="docs/phone-vote.png" alt="Answer buttons on a phone" width="260"> |

Any number of people can play. They join, type a name and take a selfie on their phones, and the TV splits them into two teams.

## Install

You need a laptop connected to the TV, and phones on the same Wi-Fi.

**Get the files:** download `LocalhostPartyGames.zip` from the [latest release](https://github.com/sreeragsreenath/LocalhostPartyGames/releases/latest) and unzip it, or use Git:

```bash
git clone https://github.com/sreeragsreenath/LocalhostPartyGames.git
```

### Mac

1. Open Terminal.
2. Type `perl` and a space, drag `server.pl` from the folder into the window, and press Return.

### Windows

1. Double-click `start-windows.bat`.
2. If Windows warns you, choose **More info**, then **Run anyway**.
3. If the firewall asks, allow private networks.

### Linux

Run `perl server.pl` in the folder, then open the TV address it prints.

### With Claude Code

Open the folder in [Claude Code](https://claude.com/claude-code) and say **"Set up and start the party games"**. To update later, say **"Update the party games"**. Claude follows the steps in [CLAUDE.md](CLAUDE.md).

## Play

1. The game opens in the laptop's browser. Press **Full screen**.
2. Everyone scans the QR code, types a name and taps **Join**.
3. Press **Shuffle teams**, then **Let's play**.

Keep the server window open and stop the laptop from sleeping. Open the TV page in only one tab.

- **Reset everything** clears players, teams, scores and used questions. There is no undo.
- **Admin** lets you correct scores. The first password you type becomes the password for that browser.

## Update

- **Git:** run `git pull --ff-only`, restart the server, then refresh the TV and phone pages.
- **Zip:** download the latest release into a new folder and start that copy.

## If a phone cannot connect

- Use the same Wi-Fi as the laptop, not a guest network.
- Turn off any VPN. If the page still does not load, turn off mobile data.
- Type the address exactly as shown, starting with `http://`.
- If the laptop changed networks, restart the server and refresh the TV page to get a new QR code.

## Security

Use this on a network you trust, and do not put it on the internet. See [SECURITY.md](SECURITY.md).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Changes are listed in the [changelog](CHANGELOG.md).

## License

The code is under the [MIT License](LICENSE). Photos and artwork have their own licenses, listed in [CREDITS.md](CREDITS.md).
