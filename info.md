# Stock Quotes for zDeck

Display regular-session stock prices and daily percentage changes from Yahoo
Finance's unofficial no-key chart endpoint. Configure up to ten comma-separated
Yahoo symbols. Quotes are manually refreshed snapshots, cached for 30 seconds;
there is no background polling. Provider timestamps may be old or delayed;
pre-market and after-hours prices are not displayed. Not investment advice.

Version 0.1.1 is a local unsigned standalone package, not a published npm release
or signed registry release. The npm name is @zdeck/plugin-stock-quotes. The user
confirms ownership of npm scope @zdeck and GitHub organization zDeck-app;
https://github.com/zDeck-app/plugin-stock-quotes is a planned repository URL.
The npm wrapper carries prebuilt dist/stock-quotes.zdx; installing the wrapper
does not install, trust or enable a zDeck plugin.

Requires Node.js 22.18.0 or newer and a compatible zDeck desktop host supporting
plugin settings and read-only values. The archive bundles the exact extended
SDK snapshot, with no runtime npm installation or API keys needed. Deliberate
refresh sends configured symbols to query1.finance.yahoo.com over HTTPS. The
plugin runs with user permissions and is not sandboxed.

Yahoo may block, rate-limit or change this endpoint without notice. The MIT
licence covers code, not market-data rights. Review Yahoo and exchange terms
before use or redistribution; no affiliation or authorization is claimed.

MIT licensed, originally by Zane Helton. Source provenance and SDK hashes are in
NOTICE inside the archive. Offline mocked tests and packaging checks do not
verify live quotes, native installation, settings persistence or rendering on
Windows, macOS or Linux. See the bundled README for setup and full limitations.
