# Security

This is a party game for a home network you trust. Do not put it on the internet.

- The server listens on all network interfaces, on the first free port from 8026 to 8036.
- Traffic is plain HTTP, and there are no accounts. Anyone on the same network can join.
- Only the laptop running the server can open the TV page. Other devices get the phone page, without the questions or answers.
- Names and selfies go to the laptop and stay in the browsers used to play. They are not uploaded to an online service.
- The pages load nothing from the internet. To find its own Wi-Fi address, the server asks the system which network it would use to reach 8.8.8.8. Nothing is sent there.
- The admin password only prevents mischief. It is not real security, so do not reuse one.

To report a vulnerability, use **Security > Report a vulnerability** on GitHub if it is available. Otherwise open an issue asking for a private contact, without the details.
