# Stock Quotes standalone plugin

Work on `dev`. Keep changes small, tested and independently committed; do not
push or publish unless explicitly authorized. Never modify sibling app, registry
or plugin repositories as part of standalone development.

Run `npm test` and `npm run build`. The only development dependency is pinned
fflate@0.8.3; install using `npm install --ignore-scripts --no-audit --no-fund`.
Generated dist/, node_modules/ and npm tarballs stay ignored. npm packaging wraps
a prebuilt archive only: keep the explicit files allowlist, no runtime/file
dependencies and no lifecycle hooks.

Keep stable id stock-quotes, protocol 1, and package/manifest versions aligned.
The four vendor/plugin-sdk files are an exact upstream snapshot; do not rewrite
or substitute the published SDK. Record any deliberate snapshot update and its
hashes in NOTICE, with regression coverage.

Tests must use first-party mocked responses, never quote-provider calls or API
keys. Retain bounded requests, fixed HTTPS origin, honest timestamps and the
unofficial-provider/market-data-rights caveats. Never claim native platform
parity or live provider verification from offline tests. Keep original copyright
and licence notices. The user confirms ownership of npm scope `@zdeck` and
GitHub organization `zDeck-app`. Source: https://github.com/zDeck-app/plugin-stock-quotes
(branch `dev`). The npm wrapper is unsigned: do not imply a signed release, or
an installation or live-operation guarantee it does not have.
