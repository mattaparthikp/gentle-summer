# gentle summer · 04 integrations

The ten photographs cover the document through line 490. The supplied excerpts and behavior tables informed the implementation. Full JavaScript and screen CSS comparisons await the appendix.

## What the browser sends

- Watchlist and Watched send searches and missing-cover titles to iTunes, TVMaze and Jikan. Kitsu handles failed Jikan searches. Wikipedia, Wikidata and Commons supply fallback artwork. The page caches successful searches. Failed poster lookups wait 24 hours before another attempt. Series use up to four Wikipedia queries as shown in the code. TVMaze and Jikan episode lists persist with the title.
- Travel keeps trip names and map pins in the notebook. Find sends an explicit place search to OpenStreetMap Nominatim. Repeated results are cached in memory and requests are spaced by at least 1.2 seconds in the tab. Driving km requests a route from the OSRM demo service. These public services have usage limits. Review capacity and provider terms before scaling. Manual kilometres and direct calculations work offline. The former automatic world map and boundary fetches have been removed.
- Restaurants loads Leaflet 1.9.4 from unpkg and uses OpenStreetMap tiles. Saved coordinates produce pins. The empty view centres on Bengaluru. Q2 keeps detail geocoding and location controls hidden.
- Apps includes 26 bus and 27 hotel destinations. These are editable static links. Coupon examples come from the photos and have not been checked for current validity.

## Decisions and limits

Q16 retains the original omission of TVMaze attribution and static booking links. Review attribution before public distribution. Q1 retains the known picker startup exception. The app queues state writes within each tab after two simultaneous first saves caused a SQLite duplicate-key error in testing. This leaves the backend unchanged and does not resolve conflicts between tabs.

Watched log cards, restaurant grading and launcher copy remain provisional. Vault login links await the Vault screen. The Vault is still locked. A failed initial state request leaves edits local for that session. The static public build has an offline service worker.

## Verification

The original integration run predates the Travel rewrite. Its Chromium checks passed catalogue, fallback artwork, cache, keyboard, episode, Leaflet retry, marker, coordinate, reverse polygon, pacing, launcher count, edit persistence and offline entry checks. The app suite passed 160 route, viewport and theme combinations, plus import, sync, reminder and failed-startup checks. Tests used isolated databases and simulated external responses. They did not verify live service availability or open the booking sites.

After building the project with .NET 10, run the following from Marginalia with Node, Playwright and Chromium available. The app suite also uses the sqlite3 CLI.

```sh
node ../verify04.mjs
node ../verify04-app.mjs
node ../verify04-extra.mjs
node ../verify-pickers.mjs
```
