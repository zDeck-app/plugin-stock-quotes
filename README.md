# Stock Quotes for zDeck

An **external**, MIT-licensed process plugin, not a built-in stock integration.
Display a stock's regular-session price and daily percentage change without an API
key, Yahoo account, Python, npm install or paid data subscription setup.
Requires Node.js **22.18.0+** and the matching zDeck app/SDK with read-only plugin
values and settings support. The released npm SDK 0.1.0 alone is insufficient;
the offline package bundles the repository SDK.

## Setup

1. Install a reviewed complete `stock-quotes` folder or local `.zdx` through
   **Settings → Integrations → External plugins → Install from… → Local .zdx**.
   Install disabled, then explicitly trust the package. A plugin is **not sandboxed**;
   it runs with your user-level permissions.
2. In **Connection settings → Load settings**, enter comma-separated Yahoo Finance
   tickers, e.g. `AAPL, MSFT, NVDA`. Up to ten entries; blank uses `AAPL`. Apply
   settings, enable the plugin, then choose **Read state**. No network request is
   made by describe, configuration, installation or enablement.
3. Use **Add control → Plugins → Stock price (may be delayed)** or
   **Stock daily change (%)**, then select the ticker in the Inspector's stock
   dropdown. Give the tile a useful label, such as `AAPL`. Price includes the
   provider's currency (not converted to your local currency).
4. Use the tile's **Refresh** to deliberately read quotes. You can also add a
   **Refresh stock quotes** button; it refreshes all configured tickers. Requests
   within 30 seconds reuse the last result, including unavailable results.
   There is **no background polling** or automatic retry.

Symbols use Yahoo Finance notation: `BRK-B`, `0700.HK`, `VOD.L`. Case and outer
spaces are normalized; duplicate symbols are removed. Use commas, not semicolons
or URLs. There is no downloaded symbol catalogue or remote autocomplete in this
version. Disable before changing settings; Apply saves through zDeck's existing
OS credential-store-backed plugin settings. Settings failures stay visible; there
is no plaintext fallback. Tickers are separate from deck exports; a recipient
must configure matching tickers. Numeric bindings are stable hashes of the
provider and ticker, so reordering settings or restarting never retargets a tile.
Removing a ticker makes its saved tile unavailable rather than choosing another.

## Data and limitations

Quotes use Yahoo Finance's **unofficial public chart endpoint** over HTTPS. No
credentials are sent. Configured symbols are sent to Yahoo when you deliberately
refresh; network access is limited by this implementation to
`https://query1.finance.yahoo.com/v8/finance/chart/<symbol>?interval=1d&range=1d`.
Redirects are refused, responses are capped at 256 KiB each, and up to ten parallel
requests share a seven-second deadline. Requests and upstream errors are not
logged. This fixed endpoint is not an OS sandbox or a promise about malicious
plugins generally.

- **Not a real-time trading feed.** Display titles explicitly warn about delay.
  A tile's timestamp comes from the provider's regular-market quote time, **not**
  the refresh time. Old/closed-market quotes retain their old timestamps; after-hours
  and pre-market prices are not displayed. Refresh does not make an old quote fresh.
- Daily change is `(regularMarketPrice − chartPreviousClose) / chartPreviousClose × 100`.
  A missing/invalid prior close disables change without hiding an otherwise valid price.
  This is not total return, adjusted portfolio P&L, or a currency conversion.
- A bad ticker, rate limit, timeout, missing currency or malformed response makes
  that symbol unavailable, without stopping other symbols or retaining an old
  successful observation as current. Correct the ticker/settings or wait and
  deliberately refresh. No raw provider error is shown.
- Yahoo can change/block/rate-limit this endpoint without notice or a service
  guarantee. The plugin's MIT licence covers its code, **not market-data rights**.
  Review [Yahoo's terms](https://legal.yahoo.com/us/en/yahoo/terms/otos/index.html)
  and applicable exchange terms before use or redistribution. This implementation
  makes no representation that Yahoo authorizes this API or commercial redistribution.
  Not affiliated with Yahoo; not investment advice.

## Standalone build and verification

Version **0.1.1** is an unsigned standalone extraction, distinct from the
historical 0.1.0 artifact. Neither the historical archive nor its release record
is replaced or signed here. Source: https://github.com/zDeck-app/plugin-stock-quotes
(branch `dev`). `@zdeck/plugin-stock-quotes` is distributed as an unsigned npm
wrapper around this prebuilt archive; this package is not signed, and no
publication outcome is claimed here.

From this repository, using Node.js 22.18.0 or newer:

```sh
npm install --ignore-scripts --no-audit --no-fund
npm test
npm run build
npm pack --ignore-scripts
```

The only development dependency is pinned `fflate@0.8.3`. No app checkout or
frontend build is needed. Output is `dist/stock-quotes.zdx`, a self-contained
archive with regular SDK files, not symlinks. The four unmodified SDK source
files live in `vendor/plugin-sdk`; see `NOTICE` for provenance and hashes. The
SDK declares 0.1.0 but contains unpublished settings/values extensions; do not
replace it with the published SDK of that version. There are no plugin assets
to copy beyond the runtime files, documentation and licence notices.

The npm wrapper contains the prebuilt archive, `info.md`, `LICENSE`, and npm's
automatically included README/package metadata. It has no runtime dependencies,
file dependencies, lifecycle hooks or install-time scripts; `build` and `test`
are explicit developer commands only. Installing the wrapper does not install a
plugin into zDeck. Archive recipients do not run npm or install dependencies.
Packaging does not install, trust, enable, sign or publish anything.

Offline first-party mocked tests cover parsing, bounds, failures, caching,
stable restart bindings and stdio. Isolated packaging checks cover identity,
versions, deterministic ZIP bytes, unsafe paths/links, exact SDK hashes and
resolution, packaged offline describe, and npm tarball contents/lack of hooks.
No test contacts Yahoo or requires API keys. These checks do **not** establish
native installation, OS credential-store persistence, webview/phone rendering,
Windows/macOS/Linux parity, market-data availability or redistribution rights.
No live provider or native host verification is claimed for this extraction.

Registry/publication work remains separate: review an immutable source/archive,
complete platform QA, and have an authorized maintainer
sign and publish a new release. No key is generated or searched for here.
