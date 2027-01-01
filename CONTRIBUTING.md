# Contributing

Bug reports, new questions and new games are welcome. Open an issue before starting a large change.

1. Fork the repository and create a branch.
2. Make the change. There is no build step: edit the files, then refresh the page.
3. Run `tests/smoke.sh perl server.pl` and `node tests/browser.mjs`. The second needs Chrome and Node 22 or later.
4. Open a pull request and fill in the checklist.

## Ground rules

- Keep it free of dependencies. It must run with the Perl on a Mac or the PowerShell on Windows.
- Make server changes in both `server.pl` and `server.ps1`.
- Use only pictures whose license allows it, and add them to `CREDITS.md`.
- Keep questions friendly for a mixed group.
- Be kind and respectful. Maintainers may remove comments or contributions that are not.

[CLAUDE.md](CLAUDE.md) explains how the code fits together.
