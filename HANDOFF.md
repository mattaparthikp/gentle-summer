# Gentle Summer · continuation guide

## Earned back and welcome screen · v2.0.19

The live app supports custom values per use, Ledger-backed operating costs and the Drifted entry names The Town Square and My Notebook. See [the user guide](README.md#money-and-savings) and [the implementation notes](#earned-back--current-branch). Keep the existing screen lock and separate real and virtual balances.

## Key-free maps · v2.0.18

- The owner wants no billing or payment risk. Do not enable paid APIs or require a Maps key. The app uses ordinary Google Maps links for external navigation and the existing static PWA for everything else. See [usage and service limits](README.md#maps-and-place-search). No infrastructure change was needed.
- `places.js` and `places.css` provide shared place search, external links and a Leaflet view in Travel. `build-public.mjs` bundles Leaflet with its license after `npm ci`. Expect 63 preview assets or 64 with accounts. Recheck provider policies before any broad release.
- `travel.js` reuses the existing plan pins and ordered events. `trip.legs` gains optional `seconds` alongside `km` for driving legs. Prior distances remain readable. Saving estimates goes through the existing rollback and stale-leg checks. No new SQL, itinerary reordering, or changes to expenses. The route line and map tiles stay out of notebook storage.
- Run `node verify-maps.mjs` for simulated checks, then Travel, Dining, Experiences, Spare Seats and update checks. `MAP_LIVE=1` opts into a real Hyderabad map and routing request. Place results in the suite are fixtures. `MAP_SHOTS` selects an existing folder. The public guest listing detail is in `verify-seats.mjs`. The production checkpoint below remains the deployed version.

## Savour · Experiences → Dining

[Savour](https://gentlesummer.com/#/restaurants) shipped in v2.0.16 on `feature/dining-diary`. It uses the existing private notebook without a schema migration. Keep the Dining tab and existing links stable. The v2.0.17 header features a seaside table at sunset or under a crescent moon. The inline SVG lives in `dining.js` with responsive framing and both themes in `dining.css`. The Cinema diary keeps its original name.

- Read [Savour](README.md#savour). `journal.js` routes `#/restaurants`, `#/plate` and `#/dining` to `dining.js`. Both Ledger and Quiet savings link back to `#/restaurants/visit/<id>`. Keep comparisons with private scope hidden.
- Each reviewed Food expense has optional `txn.meal` with `area`, `rating`, `review` and `dishes[]`. Dish prices are integer paise per line. Ratings are 0 for unrated or 1–5. The restaurant name, day, amount in rupees, payment account, comparison and any local receipt IDs use existing transaction fields. Derive totals from those fields. Never add a second discount or deposit. Travel retains review metadata on edits to personal paid meal plans. Shared itineraries should never include review metadata.

### Ordering in · v2.0.17

- No migration is needed. Existing meals without `txn.foodOrder` remain dine-out visits. Keep the existing full discount credit for those visits.
- `txn.foodOrder = {platform, edge}` belongs to the expense independently of the optional review. The edge is nonnegative integer **paise**. With a discount, `txn.deal.usual` holds the original bill in rupees and scope is `ledger`. The app discount is the difference between original and paid, less the explicit edge. Never infer the edge from a coupon. See `dining.validate` and the import checks in `journal.js`.
- `money.js` shows the full discount and actual payment. `savings.js` uses only the edge for order contributions, including history and claims. `#/money/reserve/wishlist` opens the PIN gate. No separate deposit or new wishlist record is created. An ₹800 order paid at ₹600 with ₹50 edge should show ₹150 app discount and add 5000 paise to virtual progress.
- Unlinking a review preserves the order split. Editing the same payment updates its contribution. Deleting it reverses both. `travel.js` keeps the split on the personal Food transaction only and asks before reducing the edge to fit a smaller discount. Keep it out of shared plans.
- Optional `txn.meal.dishes[].menuPrice` is an integer in paise for an ordered dish. A missing menu quote or unpriced app line does not participate in the comparison. `menuComparison` shows paired app prices minus menu prices. The separate Paid vs menu figure sums actual payments minus menu prices for orders with all recorded dishes paired. Enter all items to avoid overestimating this difference. Both totals respect the current meal filters. Keep these figures out of ledger and savings calculations. Repeats clear prices and unlinking a review drops the dish details.
- After `npm ci` and `npx playwright install chromium`, build and run `node verify-dining.mjs`. Coverage includes delivery, repeat orders, payment changes, voucher caps, PIN and wishlist progress, Travel edits, review removal, offline persistence and storage failures. Nine views at seven widths in both themes give 126 layout checks. Set `DINING_SHOTS` to an existing empty folder to collect 33 examples.
- The build contains 63 preview files or 64 with accounts. Publish only the account-enabled release build.

## Production checkpoint · v2.0.19

**[Live v2.0.19](https://gentlesummer.com/)** · [Release source](https://github.com/mattaparthikp/gentle-summer/commit/86a05c2) · [Pages deployment](https://github.com/mattaparthikp/gentle-summer/commit/d02658c)

**Start on `feature/dining-diary`** for changes and fixes. This is the combined source for the live Town Square and My Notebook welcome screen, Spare Seats, Earned back and Savour. `main` is older. `feature/spare-seats` is an ancestor and `release/v2.0.14` was the isolated Earned back release. `gh-pages` contains generated assets only. The earlier release notes and prompts below are historical. Follow the [current release procedure](README.md#public-deployment).

On another machine with Node 26, start here.

```sh
git clone --branch feature/dining-diary https://github.com/mattaparthikp/gentle-summer.git
cd gentle-summer
git log -1 --oneline
npm ci
npx playwright install chromium
node build-public.mjs
node verify-dining.mjs
node verify-seats.mjs
```

**Production checks.** All 64 deployed files matched the v2.0.19 build. A fresh guest profile in mobile Chromium opened The Town Square, Spare Seats and My Notebook. The welcome screen fit eight viewport sizes. After going offline, the test logged a ₹5,000 fuel expense against a simulated ₹50,000 bank balance and verified a single Transport transaction, ₹45,000 balance, daily chart, budget, ₹25,000 net payback and persistence after reload. All 13 local suites passed, including the upgrade from v2.0.18. Physical installs and signed-in production writes were not tested.

**Previous release checks.** All 64 files matched v2.0.18. Mobile Chromium in a fresh guest session displayed the Hyderabad map and calculated a three-stop drive. Saved estimates survived offline reload. The local upgrade suite passed from v2.0.17. Physical device installs and signed-in writes were not tested.

**Previous release checks.** All 62 deployed files matched the v2.0.17 build. Mobile Chromium opened Savour in both themes and checked seven widths. A fresh guest session saved a Swiggy order for an ₹80 dosa with ₹50 menu price, ₹60 paid and ₹5 toward wishes. The offline receipt retained both differences, ₹30 before discounts and ₹10 after. Installed users can save drafts and choose Profile → Settings → Update app.

**Previous release test coverage.** All 12 local release suites passed, including an upgrade from v2.0.16 with ledger and receipt preservation. Physical installs, signed-in production writes and Reddit OAuth remain untested. Run `verify-cloud.mjs` and `verify-seats.mjs` sequentially. Both use `dist-cloud-test`, which must never ship.

**Remaining operations.** The production Supabase project already has `cloud/seats.sql`. Do not rerun it. The board filters past shows on read. There is no scheduled deletion job. Get explicit owner approval for retention and cascading report deletion before scheduling one. Keep the Reddit importer off pending approval. Before inviting sellers, arrange moderation, support and privacy/removal guidance and test with two controlled accounts on staging. See [board operations](cloud/SEATS.md).

## Screenshots for screen changes

Show only the few screenshots that best explain the change. Include them directly in the reply, without a preview page, gallery or ZIP. Prefer phone screenshots from the actual build with fictional data. Check the other states, themes and widths during testing. Keep captures outside the repository and out of production.

For Spare Seats, set `SEAT_SHOTS` to an existing scratch directory and run `node verify-seats.mjs`. Label local examples separately from live guest captures. For Earned back, build first, then set `TRAVEL_SHOTS` to a scratch directory when running `node verify-earned.mjs`. Use the corresponding screen suite for later features.

## Earned back · current branch

Earned back first shipped separately in v2.0.14 and remains in the combined v2.0.15 release.

Open Finance → Savings → Earned back. The shortcut reveals no amounts. The existing Ledger gesture opens the same private book on Wishlist. See [the examples](README.md#money-and-savings). The PIN hides the UI only. Notebook storage and JSON backups contain readable private figures. Keep data out of public pages, shared trip payloads and the ordinary dashboard.

- `Marginalia/wwwroot/earned.js` owns the optional `db.earnedBack` object. Items have id, name, price and rate. A positive rate means Fixed per use. An explicit null means Custom each time. New and repeated custom uses start with empty value and cost fields. Switching modes preserves the entire use log. For custom items, the card shows the historical net average until break-even. Uses have id, itemId (empty for a one-off), tripId (optional empty string), day (local ISO), note, benefit, cost and count. Monetary fields are integer paise. `journal.js` validates incoming records. Existing notebooks need no migration.
- Each new `db.earnedBack.costs` entry stores `{id,itemId,category,linked:true,txnId}`. The linked expense owns the actual amount, account, local date, name, Ledger category and receipt IDs. The link stays in the private book. `costs()` ignores missing or non-expense transactions, so Ledger deletion stops the deduction and Undo restores it. Leave old snapshot costs without `linked` unposted until the user explicitly links or posts them.
- `savings.js` stages the book, transactions, settings and account balances together. `earned.js` uses the same add, reverse and remove functions as Ledger, with receipt handling through localDocs. Linking, unlinking or deleting a tracked item never moves money. Ordinary expense edits update the original transaction. Managed entries (such as linked Travel payments) still require their original editor. The running cost on **Log use** remains an estimate.
- For each item, sum (benefit − per-use cost) × count and subtract item costs. The signed result drives the card. The payback date is the start of the current uninterrupted run of days at or above the target. The monthly figure is signed activity. Quiet savings gets each item’s positive net contribution plus unlinked uses. `savings.js` adds it to the existing comparison gaps before allocating progress. It never creates a transaction, deposit or change to net worth. No separate balance is written. The older `db.assets` payback display stays independent. Prefilling an item copies the price and name only. Trip links live on the private use record.
- `finance-studio.css` reuses the book sheets, native enhanced pickers, paper, sun and dark theme. Keep controls compact. Avoid adding extra dock destinations. Active scripts come from `wwwroot/index.html`, independent of the old v1 client.
- After `npm ci`, run `node build-public.mjs` then `node verify-earned.mjs` and `node verify-finance.mjs`. The Earned back suite covers net recovery, deficits, reopening and recovering after repairs, single posting, chart dates, budgets, receipt IDs, account changes, Ledger links, delete and Undo, fixed and custom values, switching modes, both themes at seven widths, wrong PIN, actual price, trip links, repeats, edits, milestone, claims, shortfalls, backups, offline reload and failed writes. The other nine suites are in the README. Run cloud and seats sequentially since both build the same test directory.

## Spare Seats · community listings

**[Hyderabad](https://gentlesummer.com/seats.html#/seats/hyderabad) · [Bengaluru](https://gentlesummer.com/seats.html#/seats/bengaluru)**. Browse without an account. Choose **List tickets** to continue into the app and sign in. A verified account can post up to five offers per rolling 24 hours and close its own offers. Sellers supply a public Reddit username. The username is self-declared. Payments happen outside the app.

**Reddit imports remain off.** The access request was submitted. A seller linking to a Reddit profile is a community listing. An empty board is expected when nobody has listed tickets. See [board operations and approval status](cloud/SEATS.md).

The Drifted welcome screen offers **The Town Square** and **My Notebook**. The Town Square opens `blog.html` with a Spare Seats tab for `seats.html`. Both pages run without the notebook or account bundle. The public board fetches offers anonymously. Posting and reporting move into the account-enabled app. My Notebook opens Travel Home with the full dock. The wordmark on Travel Home and on either public page returns to the welcome screen. These links provide navigation only. Anyone with access to the device can open My Notebook. The built PWA includes both public pages. A raw .NET preview lacks the generated pages.

Open **Experiences → Spare Seats** or use `#/seats/hyderabad` and `#/seats/bengaluru`. The four dock destinations stay intact. Browse Movies, Theatres or Tonight and filter by date, price per seat, quantity, language, format, source or search. Last call means the next three hours. Times use India Standard Time. Listing details show an unverified seller contact or the original Reddit post. Public offers stay separate from personal records.

Run `node verify-seats.mjs --demo` after `npm ci` for a disposable local demo. The production database migration is installed. Use fictional listings locally. Alerts, payment handling, purchase imports and a moderation dashboard remain outside this release.

The active board lives in `Marginalia/wwwroot/spare-seats.js` and `spare-seats.css`. The router in `journal.js` mounts it with a narrowly scoped client from `cloud/account.js`. The server migration and importer are in `cloud/`. Keep the same masthead, typography, themed controls, dialogs and bottom navigation. The public shell is generated by `build-public.mjs`. The board remembers `gs.seatCity` locally and clears results offline. Keep public offers out of `marginalia.v1` and out of the service worker cache.

---

## Historical releases and earlier development notes

Use the checkpoint at the top for current branch, testing and publishing instructions.

## v2.0.13 · Private vault preview

Source `633bba6` on `feature/private-vault` builds 56 files with account support. Pages commit `db07071` contains the release with the compact cards illustration, themed restore controls and shared confirmation sheets. All nine automated suites passed, including upgrading from v2.0.12. All 56 HTTPS responses matched the build. Mobile Chromium verified profile navigation, the card illustration, restore picker and an offline reload on gentlesummer.com.

Do not use real credentials during testing. Arrange an independent security review and test on actual installed Android and iOS PWAs before relying on this for secrets.

- `build-public.mjs` packages the vault UI, styling and local font as a sandboxed srcdoc inside `private-space.js`. The opaque frame has hash-pinned script and style, no network access under its CSP, and no form destinations. Keep private data inside the frame. The host application, release chain, browser, device and extensions must still be trusted. This design cannot protect against a malicious replacement client, phishing, screenshots, clipboard managers or a compromised device.
- `vault/ui.js` uses Web Crypto with PBKDF2-HMAC-SHA-256 (600,000 iterations, 16-byte random salt) and a non-extractable AES-256-GCM key. Each save uses a random 12-byte IV. Version 1 authenticates a fixed domain and encrypts the whole item list. Backup restore validates by authenticated decryption first. No recovery key. Changing the passphrase re-encrypts locally with a new salt. It cannot revoke older exported copies.
- The host stores the envelope in a separate IndexedDB database per notebook owner, with a compare-and-set revision. A MessageChannel transfers encrypted records, Finance options and explicit neutral account creation requests. Only a new account ID, type and initial amount are needed for creation. The two stores are separate. If posting fails, the private item stays saved and can be relinked. No account number, vault label or credential belongs in the notebook, logs, sync or URLs.
- Navigation, profile access, hidden pages and inactivity destroy the frame. A BroadcastChannel sends a lock signal to peer tabs on manual lock and passphrase changes. Frame removal limits lifetime but cannot guarantee memory erasure.
- The illustrated Vault heading and backup picker live inside the sandbox in `vault/ui.js` and `vault/style.css`. The OS handles file selection. Outside the sandbox, use the asynchronous `window.summerConfirm` in `summer-controls.js` for confirmations such as notebook replacement, sync conflicts and shared trip changes.
- Run `node verify-vault.mjs` after building. `verify-cloud.mjs` separately checks signed-in linking and isolation with synthetic sessions. Regression checks include Travel, Finance, Experiences, Vouchers, Blog, Documents and Update. The older `wwwroot/vault.js` stub is outside the built PWA.

## v2.0.12 · Manual app updates

Published source `a486bbe` on `feature/app-updates` via Pages `d096786`. All eight suites passed and all 55 HTTPS responses matched the release. Profile → Settings → Update app runs a manual worker check and activates the new shell. `journal.js` reloads only the requesting window when its version differs. The worker waits for a complete cache and matching version before it can activate. The previous automatic update path remains available. Keep release labels unique and never clear notebook or attachment storage during upgrades.

Run `node verify-update.mjs` after building. Set `GS_PREVIOUS` to the previous Pages worktree to also test upgrading from that build before replacing it.

## v2.0.11 · Local attachments, vouchers and travel offers

Branch `feature/local-documents` includes the voucher wallet changes and builds 55 files with account support. Published source `79e8496` via Pages `34b1bb6`. All seven suites passed and all 55 live responses matched. Keep main unchanged.

- `local-documents.js` stores names and blobs in a separate IndexedDB database keyed by notebook owner and UUID. Only `localDocIds` live on trips, plans or independent transactions. Never put files into the synced photo store or notebook. Guest migration moves local keys after the cloud copy is verified. A restore elsewhere has IDs only. Sign-out leaves files on this device, scoped to that account.
- The trip's Plan tab gathers attachments from its bookings. Edit the source entry to remove a booking file. Linked ledger entries read from the plan. The public build bundles PDF.js and its worker and license for offline use. Preview failures retain the Save a copy option.
- The Travel question and link come from `travelTopics` in `blog/render.mjs`. The generated pages use case-insensitive post topics. Only bus tickets currently has an article. The other four categories link back to all posts until populated.
- Run `verify-documents.mjs` and `verify-blog.mjs` with Node against the built output. `verify-cloud.mjs` tests the guest handoff and missing files in a clean profile using local fixtures. Also run Travel, Finance, Experiences and Vouchers checks before release.

## Voucher wallet preview

Local branch `feature/voucher-wallet` builds 45 files. Included in v2.0.11. Follow README for publishing and keep main unchanged.

- `journal.js` owns the four fixed destinations, section links and the seven-day reminder dot. `voucher-wallet.js` implements `#/vouchers` and the `#/coupons` alias, category deep links such as `#/vouchers/travel`, inline trip suggestions and private offer editing. A code can be copied without changing its status.
- `offerWallet` travels with each private notebook, including sync and JSON backups. Older v1 coupon, voucher and referral arrays remain separate and untouched. No coupon data is included in the shared itinerary projection. The reminder is in-app only. No background notifications, real coupon redemption or financial postings.
- Run `node verify-vouchers.mjs` on the built client for lifecycle, layout, clipboard, trip context, offline and date rollover. `verify-cloud.mjs` uses local fixtures to verify private sync, clean-profile restore and exclusion from shared itineraries.

## Experiences v2.0.10

Published source `4571894` on `feature/experiences` via Pages `ca3b521`. All 43 live responses matched the release build. Keep main unchanged.

- Top-right Profile or your name → Settings now holds theme, backup, archive, blog and other sections. The install button uses the browser prompt when available and otherwise opens platform help. Installed standalone mode hides it.
- `experiences.js` reads cinema visits and stores ratings in the notebook's `experiences` collection. The diary uses ticket metadata when available and retains the saved snapshot when a ticket is removed. Personal ratings are excluded from shared itineraries.
- For trip comparisons the linked Finance transaction owns the discount when you pay. A friend’s comparison stays on the plan. Trip splits and account postings use actual payments. Edit linked comparisons in Travel.
- Preview checks passed with `verify-experiences.mjs`, `verify-cloud.mjs`, `verify-travel.mjs`, `verify-finance.mjs` and `verify-blog.mjs`. The Google and cloud tests use local fixtures. Browser install prompts were simulated. Verify actual installation and keyboard behavior on a physical phone.

**Accounts and sync** on `feature/experiences`. See [setup and verification](cloud/README.md). The Supabase migration is installed. Sign-in checks Google provider availability on each attempt. Guest records stay local. Export JSON before clearing site data.

## Transport v2.0.9

Source `f55c1b4` on `feature/public-blog`, Pages `87f0207`. Verified all 41 live files against the build. Travel, Finance, blog and cloud tests passed. The shared clock keeps focus during touch shortcuts in mobile Chromium emulation. Physical keypad testing remains open. Existing rides default to Other on edit.

## Travel offers v2.0.8

Published source `d4237ce` on `feature/public-blog` via Pages `21ee490`. All 41 production responses matched the release. Blog checks passed. Travel links and post titles now open with a question about the reader’s plans. Supply `question` and `icon` for each Travel post and explain the provider and eligibility in the summary and article. See README for the hotel example.

## Public blog v2.0.7

Published source `e2cd017` on `feature/public-blog` via Pages `e996f90`. All 41 HTTPS responses matched. Blog, Travel, Finance, cloud and installed upgrade checks passed. The live mobile Chromium smoke test used a test-only certificate bypass and stopped before personal login. The Google provider is now enabled. Supabase reported a Google sign-in and synced notebook via existence checks.

Public HTML comes from `blog/posts.json`, `blog/render.mjs`, the shared masthead, CSS and local illustrations. The first Travel-tagged post appears on Travel Home and each trip plan. Run `node verify-blog.mjs` after building. The zingbus 30% offer for both parties was checked against its Google Play and App Store listings. The referral code itself has not been redeemed.

## Accounts v2.0.6

Published source `e44e10f` on `feature/google-sync` via Pages `e506270`. All 39 HTTPS responses matched the build. Chromium verified the account sheet, disabled-provider handling, guest ledger and offline reload using a test-only certificate bypass due to cloud browser trust errors. Travel, Finance and local cloud tests passed, including an offline v2.0.5 upgrade.

- Project `orbqgpylhjfwdtwatniw` in the separate organization is healthy. Migration `private_notebooks_and_shared_itineraries` is installed. Anonymous RPC returned 401. A transaction rolled back after testing access isolation, stale writes and viewer restrictions with two temporary users. Private tables intentionally deny direct access. Authenticated RPCs enforce permissions.
- At release, Google was disabled. Follow [provider setup](cloud/README.md). No rebuild is needed when the correct provider and redirects are configured. Verify the real Google round trip, migration from guest and clean-profile restore before clearing local records. Use the phone containing the old records for the first sign-in.
- Release builds need production GS_SUPABASE_URL and GS_PUBLISHABLE_KEY. Use the publishable key from the project connector. Do not publish the test fixture or any secrets.

## Finance v2.0.5

Source `b72cf4e`, Pages `7ebffab`. All 38 live responses matched. Both suites passed. New movie tickets belong to Travel. Ledger offers Expense, Income and Transfer, preserves edits for v2.0.4 tickets, and links trip payments back to Travel. Wishlist progress uses a sun marker.


## Finance v2.0.4 on finance/travel-style

Published source `23c4de8` via Pages `94d5d1f`. All 38 HTTPS responses matched the release build. Both test suites passed. Keep `main` unchanged.

- Run `node build-public.mjs`, `node verify-travel.mjs` and `node verify-finance.mjs`. The release has 38 static files. Set `TRAVEL_SHOTS` to a scratch directory for inline design reviews including the dialogs. Keep test data and screenshots outside the repo.
- `journal.js` owns the local notebook, navigation, and reversible account posting. `finance-studio.js` adapts that data for the ledger and savings views and implements Net worth. `finance-studio.css` reuses Travel's type, colours and component sizes. All select, date and time controls use `summer-controls.js`.
- Ledger uses `#/money` or `#/finance`. Open `#/accounts` for assets and debts and `#/money/reserve` for actual savings. Entering Finance runs existing due schedules, including local interest and opted-in EMI entries. No bank API is involved. Savings movements are manual records separate from account postings.
- Keep trip expenses editable through Travel. The ledger links to the original plan. A friend payment or estimate creates no owner charge. Standalone movie tickets in Finance create a ledger transaction and a matching visit. The calendar date of the visit is independent from the payment date.
- Test both standalone and shared ticket edits and undo before release. The private wishlist is a screen lock only. Backups still include private data.

## Travel v2.0.3

Published source `03aacb0` via Pages `09ff46b`. The 34 public responses matched local files. Chromium with test certificate bypass reported v2.0.3 and reloaded offline. `summer-controls.js` enhances date, time and select inputs in the active forms. Retain the native field for validation and dispatch input and change on selection.

## Travel refinement on redesign/drifted

Published v2.0.2 from source `0f3c6e2` via Pages `dc799c3`. All 32 HTTPS responses matched the build with curl. Mobile Chromium confirmed Settings and offline reload with certificate checks bypassed in the test browser due to local trust errors. Cache `gentle-summer-shell-c89834e37e527383`. Keep the Gentle Summer masthead and right-aligned section label. The dock has Home, Trip and Friends. Each trip has Plan, Timeline, Friends and Trip costs. The old Memo link is gone. Keep the photo archive under Trip → Settings and the day cameras on Timeline.

- `travel-costs.js` uses integer minor units. An empty payer means the owner, and a named payer never creates a Money transaction. A missing split uses the current group. An explicit array fixes the participants, including the empty string for the owner. Edit linked expenses before removing a named participant. Standalone expenses stay off the timeline.
- The trip camera stores a resized cover in IndexedDB. The trip holds the media ID, crop position and overlay darkness. Preserve journal covers and uploads during backup and restore.
- Run `node build-public.mjs` then `node verify-travel.mjs` for the current flow, including payer changes, custom shares, cover backup and reversal of linked payments. Follow the release procedure below for the next requested deployment.

Use the bundled Source Sans 3 variable font for the interface and keep the serif wordmark. The shared card and control radii are 8px and 6px. Movie ticket, Meal and Activity use the same ink illustrations with a sun accent on Plan and in their editors.

For design reviews include the in-app popups, payment states and confirmation dialogs alongside the main screens. Run `mkdir -p /tmp/travel-review` and `TRAVEL_SHOTS=/tmp/travel-review node verify-travel.mjs` after building. The preview suite captured 95 views in Chromium using sample data, including 2 desktop views. Native browser and OS prompts vary by device. Keep screenshots outside the repo.

Preview `a0da50a` passed the Chromium suite across 12 widths and both themes. An installed v2.0.1 worker updated to the preview locally and kept the five-day trip, paid ticket, linked records and account balance through an offline restart. Physical device checks and live distance providers remain unverified.

## Previous Drifted build

Published v2.0.1 at [gentlesummer.com](https://gentlesummer.com/) from source `5e037fd` via Pages `ffb5300`. All 31 live responses matched the build. Mobile Chromium emulation verified Explore, Trip → Settings, offline reload and Memo. Cache `gentle-summer-shell-4b9b7944ee150031`.

Work on `redesign/drifted`. The previous implementation is preserved at `c7f2a9f` on `version-2.0`. Keep `main` unchanged. Release only on request from a fresh `dist` build. See [deployment](README.md#public-deployment).

- The attached three-screen reference replaces the old design. Keep the uninterrupted sky and Explore action at `#/travel`, the photo cards at `#/travel/all` and the editorial photo rows at `#/travel/journal`. Use `#/travel/trips` for the full list and Settings. Friends matches names on this device and supports optional portraits.
- `index.html` loads five scripts and four stylesheets. No legacy shell, sidebar, global picker or Money view is mounted. `journal.js` reads and writes the existing document, preserving other modules. `drift.js` stores photos locally, including friend portraits. The hidden Money, account and movie records still update from paid plans. Do not seed production with example trips.
- Run `node build-public.mjs` and `node verify-travel.mjs`. Set `TRAVEL_SHOTS` to an existing scratch directory for mobile screenshots. The other suites target older versions. Use `node build-public.mjs --release` only against the fetched Pages parent when preparing a production candidate. Trip → Settings contains the version and backups.
- Tested the offline worker upgrade from v2.0.0, phone and desktop layouts, portrait changes, memo backup restoration, inactive routes, payment reversals, and mocked distance providers in Chromium. Physical phone and real routing checks remain open.

## Archived release history

## Drifted v2.0.0

- Published [source 6a9cbd9](https://github.com/mattaparthikp/gentle-summer/commit/6a9cbd92b6e0073ab4d3068cdff8c799be9aba88) as [Pages 06034b6](https://github.com/mattaparthikp/gentle-summer/commit/06034b656bf1d3877a3f8170e37dd67ba02537d1). The domain stayed on `gh-pages`. The `main` commit remains `f8f5010`.
- The release suite passed with 12 viewport widths, both themes, all inactive routes, paid ticket edits and reversals, simulated routing, offline journal reloads and photo backup restoration including the selected cover. An installed v1.0.3 worker upgraded with a five-day trip, paid movie, account balance and linked records intact through an offline restart.
- All 62 HTTPS checks matched the release, including the root, worker and 60 precached files. Verified More, Plan a trip and offline reload in mobile Chromium emulation. The live desktop browser showed the old shell on first visit and loaded Drifted after closing and reopening the tab. The cache is `gentle-summer-shell-e8f0c59d4e9ee528`. Physical phone and live routing service tests remain open.
- [Trips](https://gentlesummer.com/#/travel) opens at the root. [Journal](https://gentlesummer.com/#/travel/journal) collects memories by trip and day. See [the Travel guide](README.md#travel) and [static release procedure](README.md#public-deployment).
- `body.v2` enables the release gate in `app.js` before any hidden route can run. Other routes display Coming soon. Shortcuts, reminders, renewals and dues are paused. Restore individual modules deliberately, including their navigation, background processing and tests. Existing installations with a cached Today shortcut can use Trips on the dock.
- `mobile.js` and `drift.css` own the responsive shell. More includes the release label, installation, theme and backup controls. `travel-home.css` styles the library and journal. `travel-trip.css` handles Plan and Timeline. Keep the Geist license and offline asset list in sync with `build-public.mjs`.
- `travel.js` uses the existing `marginalia.v1` document. Paid entries still post to local accounts and update linked movie records. Estimates never post. `trip.journal` holds text and photo IDs. `drift.js` handles JPEG storage in IndexedDB, with fresh IDs on JSON restore. A journal cover falls back to its bundled image if the memory disappears. Photos are device-local even for the optional .NET host.
- Use `node build-public.mjs` and `node verify-travel.mjs` for v2. Use `--release` on the build after fetching the production parent. `verify-public.mjs`, `verify-mobile.mjs`, `verify-money.mjs` and `verify-net-worth.mjs` exercise the v1 screens and require the old branch. All instructions below this checkpoint are archived v1 context.

## Travel release v1.0.3

- [Live Travel](https://gentlesummer.com/#/travel) · [source 154e586](https://github.com/mattaparthikp/gentle-summer/commit/154e5862b585f2094fc2cb5bed55c3d201f8fae9) · [Pages f2bbb3a](https://github.com/mattaparthikp/gentle-summer/commit/f2bbb3a64a8528ea3a51baef68509ec9a6288e16). The release kept `main` at `f8f5010`. A separate documentation commit records verification.
- The user requested a compact Bloggy-inspired redesign. Keep the tilted alternating photos, warm background, angled detail cover, flat rows, DM Sans and the existing dock. On phones the cover replaces the masthead only inside a trip. Go back to the list for the theme and installation controls.
- Read [Travel](README.md#travel) and the payment notes below. The cover names and editable suggestions are in `travel-art.js`. Keep the `travelMedia` list in `build-public.mjs` in sync with the photos, font and license. Older Rail covers use Peaks without rewriting stored trips. The heart toggles `trip.favourite`. Only Create trip saves an idea.
- All five release suites passed. Travel covered 12 widths, both themes, the Saved and Past filters, ideas, cover selection, offline images, linked payments and legacy entries. A separate Chromium upgrade test verified that a five-day trip, a paid movie and its account balance survived the transition from the v1.0.2 worker to v1.0.3 and an offline reload. Over HTTPS, the root, worker and all 56 precached URLs matched the build. Verified the live desktop layout, mobile version, photos, Add trip and offline reload in Chromium using cache `gentle-summer-shell-fe478f716d3cb6c1`. Physical phone and live routing provider tests remain open.

## Travel release v1.0.2

- [Live Travel](https://gentlesummer.com/#/travel) · [approved source 82de0c7](https://github.com/mattaparthikp/gentle-summer/commit/82de0c7ffad12b34b33740b87abea8371ea78bac) · [Pages build 79f6383](https://github.com/mattaparthikp/gentle-summer/commit/79f6383d89adf1fd1d5b730a003fdfbc71edaf65). Preview `2c7b212` shipped as v1.0.2. The source branch includes a documentation update after the release. `main` stayed at `f8f5010`.
- All five browser suites passed on the numbered release. The HTTPS root, service worker and 45 precached URLs matched the built files. A fresh Chromium profile opened Travel and its Add trip sheet at 390px, showed v1.0.2 in More, reloaded offline and displayed the version in the desktop sidebar. The cache name is `gentle-summer-shell-e30d123216faf132`.

- Start in `Marginalia/wwwroot/travel.js` for trip editing, day order, distance connectors and payment posting. This earlier release used three illustrated SVG covers. The trip list, plan and timeline use `travel-home.css`, `travel-trip.css` and shared `travel.css`. See [Travel](README.md#travel) for the interaction guide.
- Keep `db.trips` and `db.plans` in the same document. Earlier plans remain unscheduled and older costs stay estimates. Days are one-based, with zero for unscheduled. The timeline derives arrivals and check-outs from the same plan. Distances follow adjacent stop IDs and places. Stored driving estimates also depend on both pins. Do not automatically send trip details to mapping services.
- `txId` on a plan and `tripId` / `stopId` on an expense form the link. Use the shared posting helpers in `app.js`. Money routes edits to Travel and the private savings picker excludes these expenses. Edits reverse the old payment first. The public client restores the previous state if browser storage rejects a save. Check dated movie bookings in Cinemas and Watchlist, plus the Calendar week link. Changing a trip date must preserve its payment dates.
- Run `node build-public.mjs` and `node verify-travel.mjs` from the repository root alongside the four existing public suites. The Travel suite uses an isolated Chromium profile, a five-day Bengaluru trip, 12 viewport widths, both themes, simulated lookup and routing responses, failed storage, offline writes, deletion and legacy entries. Set `TRAVEL_SHOTS` to an existing directory to capture examples. Check real phone keyboards, installed PWA behaviour and external mapping availability separately.

## Money release v1.0.1

- [Live Money](https://gentlesummer.com/#/money) · [approved source ca28b01](https://github.com/mattaparthikp/gentle-summer/commit/ca28b0171d45a2c7475d032f1cd5367bb2e5d40e) · [Pages build 0672f91](https://github.com/mattaparthikp/gentle-summer/commit/0672f9101f65684f1883c9f431f31096e6d2876f). The user approved preview `0112cb8`. The source branch includes a documentation update after that build. `main` stayed at `f8f5010`.
- This release includes the new ledger and transaction editor (`9d8fc31`), flat actions and full-tile navigation (`9b13c03`), and the illustrated coast (`ca28b01`). Start in `Marginalia/wwwroot/money.js` and `money.css`. The shared account posting code is in `app.js`. Manual savings and private comparisons are in `savings.js`.
- All four browser suites passed against the numbered release. Money covered 12 widths in both themes, including large INR amounts, offline reloads, failed saves, budget limits, pointer and keyboard input and navigation near tile edges.
- Live verification passed over HTTPS. The root, service worker and all 43 precached URLs matched the release bytes. A fresh Chromium profile loaded the Money dashboard, opened the expense sheet, displayed v1.0.1 in More and the sidebar, then reloaded Money offline using cache `gentle-summer-shell-5863c7d4abc95b51`.
- Physical iOS and Android checks remain open. In an installed PWA, verify the version in More, drag across the daily chart, open the expense sheet with the keyboard up and check offline relaunch. Use a disposable profile for test entries. No further redesign or numbered screen has been selected.

## Mobile refinement checkpoint

The first mobile release used source `d6bf77e` and Pages commit `f7548f4`. The v1.0.0 follow-up softens controls and panels and introduces automatic release numbering. Continue from the tip of `preview/mobile-refinement`. The release uses a separate commit on `gh-pages`. Check the remote refs and deployed assets before reporting what is live. Keep `main` unchanged for this release.

- Today and Tasks share the compact entry row. Keep Today’s field free of placeholder text, the accessible New task label and the date and time controls. The phone header and the desktop sidebar share the sun mark and three-colour rule.
- Money keeps the compact layout with an illustrated coast above the daily chart, paired minus and plus actions and aligned Spending and Budget bars. The inline SVG in money.js uses the chart date for the sun, reflection and boat. Keep the artwork separate from the data plot. Use the same category colours in the overview and transaction list. The Net worth and Real savings links fill their entire halves of the navigation card. Keep padding on the links so edge taps, hover and keyboard focus cover the whole tile. Keep the heading gesture and the slash shortcut for entry.
- No schema or storage-key changes are needed. A preview domain and the live domain have separate browser data.
- Check `verify-public.mjs`, `verify-mobile.mjs`, `verify-money.mjs` and `verify-net-worth.mjs` against a fresh build. The mobile suite checks 21 routes at six widths, control and panel radii and straight ledger rows at 390px, theme switching, offline restart, transaction undo, category display and private savings. Net worth covers both themes at 14 widths. Physical Android and iOS checks remain open.

## Net worth checkpoint

[Net worth](03-finance-net-worth-status.md) is screen 6 of 25. The account screen uses the same transaction helpers as Money. Keep interest as an expense and repayments as transfers. Preserve automatic processing on Finance renders, the existing App savings route and the compact mobile shell. Keep the shared account helpers and the private book controls when updating This month. See the screen report for assumptions about Kept and payoff estimates.

## Money and private wishlist

- The Money dashboard in money.js and money.css includes a daily chart, four recent entries, search, category filters, budgets, Net worth and Real savings. Add and edit use a bottom sheet on phones and a compact dialog on desktop. Preserve the Money heading interaction and local screen lock in savings.js. The private screen is never a hash route. Lock on navigation, page hide and inactivity. Keep private values out of the public ledger, links, and toast messages.
- For ordinary expenses and comparisons entered via Paid less? (`deal.scope === "ledger"`), Money uses actual spending. Show the gap under Discounts. Older deals and private book comparisons have no public scope. Keep their ledger and budget value at `deal.usual` and exclude their gaps from Discounts. Both kinds of deal count toward virtual wishes. Account posting always uses the actual payment through applyTxn. Preserve historical deal.aside metadata.
- Transfers are separate from income and expense totals. Reverse edits before reposting, restore state if a public browser save fails and preserve linked cinema visits. Monthly limits live in db.budgets.envelopes with an empty category name for the overall limit. Preserve earlier recurring category keys. See README for budget totals and limit precedence.
- db.wishes is a priority list with targets in hundredths. Claimed wishes consume their target first. Open wishes share the remaining discounts from the top down. Derive progress again after edits, removals or undo. The unrelated db.realSavings holds signed entries in hundredths for the manual tracker at #/money/reserve.
- db.bookLock controls screen access. It does not encrypt stored data or exports. Keep the disclosure visible during setup. Run the mobile test in a disposable profile.

## Mobile and offline release

Every production push must get a new version. Fetch `origin/gh-pages` and use `node build-public.mjs --release` before the checks below. The build reads the last Pages version, increments the patch number and embeds it in the offline shell. Plain builds are previews. Verify the new number in More next to Sections and below the desktop wordmark. Include it in the Pages commit and the deployment report. If Pages advances during testing, rebuild against the updated parent. Keep this process for rollbacks too.

- At 980px and below, mobile.css and mobile.js provide a dock, a More dialog using the existing navigation and a single-pane note editor. Check touch controls, date entry and safe areas when adding screens.
- Keep the original serif headings, italic Daybook summaries, monospaced labels and system sans stack in styles.css. Use the shared corner sizes in mobile.css. Small markers use 3px, buttons and fields use 6px, and panels use 10px. The More sheet rounds only its top corners to 12px. Keep the phone header, bottom navigation, ledger rows and dividers straight. Keep phone page headings around 21–24px and body text around 13–14px. Keep the larger wordmark, theme toggle and touch targets. The dock indicator follows the active route. Press ripples, page transitions and sheet entrances respect reduced motion. Drag the header down to dismiss More. The task filter row scrolls horizontally to reveal the active filter.
- The public build generates sw.js using pwa/worker.js, the versioned list of 40 CSS and JS files, Travel media, HTML, icons and manifest. Keep new assets in the build list. Close all app windows and reopen after an online update to activate a waiting worker. The local .NET server remains separate.
- Keep marginalia.v1 compatible. Public saves write synchronously to localStorage and request persistence when supported. Clearing site data can erase entries. See README for backup and installation steps.
- verify-mobile.mjs runs against dist with an isolated persistent Chromium profile. It tests touch feedback, reduced motion, sheet dismissal, a next-day offline restart, a second offline entry, failed writes, note editing and 21 routes at six widths from 320px to 768px. Set PHONE_PREVIEW to an existing folder to capture screenshots.

## Previous Watchlist checkpoint

- [Live Watchlist](https://gentlesummer.com/#/watch/movie) · [source at this checkpoint](https://github.com/mattaparthikp/gentle-summer/commit/e2c7117) · [published build](https://github.com/mattaparthikp/gentle-summer/commit/08a74eb). These links describe an earlier milestone. Continue from the source branch named above.
- The release was rebuilt and compared with the live HTML and all 33 referenced CSS and JS files. The Watchlist checks passed at eight widths from 320 to 1400 px. Catalogue and guide tests used simulated responses. Availability of individual external services can vary.
- **5 of 25 planned screens implemented.** The next screen has not been chosen. A natural continuation is `03-screens/watched-shelf.md`, the separate Watched log. Wait for the user's choice and photos. There is no pending Today redesign.
- The numbered reference documents were supplied as photographs in stages. The public repo contains implementation reports and code. It does not contain the complete photographed specifications. A new chat may need the user to attach the next set. Folder suffixes have been reused, so identify the active document by its editor tab and line numbers.

## What to preserve

| Area | Working behavior and source |
| --- | --- |
| 1 · [Today](03-today-daybook-status.md) | `#/today` is the default. Preserve the greeting, horizontal timeline, inline entry with the paired date and time controls, and the “Room to breathe” empty state. The latest user preference is no task placeholder on Today. Keep the New task accessible name. The Today entry uses Avenir Next with fallbacks at 14px and the pickers at 12px. Tasks retains its own placeholder. Earlier photo copy and CSS byte counts predate these edits. |
| 2 · [Tasks](03-tasks-status.md) | `#/tasks/all` shares task data, parsing, rows, drawers, reminders and daybook.css with Today. Check both routes after shared changes. |
| 3 · [Notes and notebooks](03-notes-status.md) | `#/notes` and `#/notebooks` share the notebook shelf, editor, tags and task backlinks. Keep edits and promoted tasks through reload. |
| 4 · [Calendar](03-calendar-status.md) | `#/calendar` derives meetings and timed pins from tasks. Preserve the shared responsive rules at the end of calendar.css. |
| 5 · [Watchlist](03-watch-status.md) | `#/watch/movie`, `tv`, `anime`, `animovie` and `rewatch` share search, cover upload, Hype and Compact views, bookings, priority, episode progress, ratings and Undo. |
| 6 · [Net worth](03-finance-net-worth-status.md) | See the account rules above and run `verify-net-worth.mjs` after shared ledger changes. |
| Extra · [Money](README.md#money-and-savings) | `#/money` and `#/money/YYYY-MM` share the monthly ledger. `#/money/reserve` holds manual deposits and withdrawals. |
| Extra · [App savings](README.md) | `#/referrals` remains the route under Finance. Preserve the custom code at the end of apps.js and apps.css when rebuilding Apps. Coupons and expiry belong to the app. Accounts, passes, credit balances and purchases belong to each account. Unspent credit is excluded from savings. See README for the calculation and examples. |

Other routes include working previews and integrations. Check the README route table and search for `STUB` before assuming a feature is finished. Older rebuild notes capture earlier milestones. Prefer the latest user direction and current tested behavior for intentional changes.

## If Watched is next

1. Inspect `viewWatched` in `Marginalia/wwwroot/app.js`. It still renders a temporary form and log. Search for the shared `watch` form handler, `rate` and `rewatch` actions, `watchedInput`, keyboard shortcuts and the router before replacing it. The older log rating prompt uses a ten-point scale. Watchlist records numeric 0–5 ratings. Preserve existing entries and check the new reference before deciding on any conversion.
2. Reuse `lookTitles`, `enrichAll`, `watchMeta`, `queueWatch`, `logWatched`, `posterOf`, `pickCover`, `dots` and the existing metadata where appropriate. Check [external integrations](04-integrations-status.md). A queued series uses a seen map keyed by S1E1 and episode tuples. A watched entry stores an episode count. Rewatch creates a new queue item and preserves the prior log entry.
3. Review `watch.css`, `watch-shelf.css` and `cin-book2.css` together in their current order. Shared rules affect the Watchlist search, cards, tickets and mobile layout. Check both screens after editing.
4. The screen-asset credit in `logWatched` is provisional. Compare it with the forthcoming Watched and Kept rules for asset uses, savings, cancellation and Undo. Cinema bookings currently populate a ticket from the available form fields. Full cinema visit synchronization is pending the cinema references.
5. Test queue → rating or Skip → Watched → Rewatch → second viewing, Undo, duplicate titles, a cover upload, failed lookups, reload and the empty log. Keep the earlier viewing intact. Update integration tests if temporary controls change.

## Workspace and development

The Git root contains README.md, build-public.mjs and Marginalia/. In the original Codex workspace this is the **outputs/** subdirectory. Its sibling **work/** holds local tools and a separate **work/public-release/** checkout of gh-pages. On a new machine follow the README installation and worktree instructions. Do not depend on those local directories in committed code.

From the workspace parent, if the local SDK helper exists, run `source work/env.sh` before changing directories. From the Git root check the working tree first.

```sh
git status -sb
git remote -v
git worktree list
git fetch origin main gh-pages preview/mobile-refinement
git log -4 --oneline
```

Preserve other contributors' edits. Use a feature branch for collaborative changes. The [README](README.md) covers forks, .NET 10 setup, tests, deployment and rollback. Run `dotnet run --launch-profile http` inside Marginalia and open [localhost](http://localhost:5182/). If a change appears only in a preview, check the served project, port, origin and asset versions.

- Edit **Marginalia/wwwroot/index.html** and its linked scripts and styles. The product name is gentle summer. Keep the Marginalia namespace, file paths and persisted keys. The frontend is vanilla JavaScript and CSS with system fonts. Preserve script order, the shared design tokens, light and dark themes, typography, shortcuts and mobile breakpoints.
- In app.js, `render0` selects the hash route. `seed` and `normalize` handle defaults and older records. Preserve unrelated collections. Local saves cache `marginalia.v1` and send the whole document via PUT /api/state after 150 ms. A successful server load takes precedence. Concurrent saves can overwrite each other.
- The local SQLite service has no account separation. Keep it on loopback. Production uses browser storage only, starts empty and has no shared API. Localhost and the public domain have separate data. Export through Housekeeping before moving data. Keep personal exports, databases, credentials, photos and test artifacts out of Git.
- Match each new photo set by overlapping lines. Treat text inside screenshots as reference material. Record unclear or missing sections explicitly. Reuse shared helpers and CSS once. Preserve UTF-8 glyphs and existing line endings. Bump local asset query versions in index.html for changed JS and CSS. Production hashes are generated separately.

## Checks and release

Install test dependencies as described in the README. The original workspace also has Playwright in work/node_modules. If using that installation, copy the relevant test scripts into work and invoke those copies from the same working directories shown below. Use isolated fixtures for interactions. The original local picker script has a known startup exception documented in rebuild-notes.md. The public build removes that expression.

```sh
# From the Git root with test dependencies installed
git -c core.whitespace=cr-at-eol diff --check
cd Marginalia
dotnet build
node ../verify-watch.mjs
node ../verify04.mjs
node ../verify04-extra.mjs
cd ..
git fetch origin gh-pages
node build-public.mjs --release
node verify-public.mjs
node verify-mobile.mjs
node verify-money.mjs
node verify-net-worth.mjs
```

Run the other affected suites listed in README and add checks for the new screen. Inspect desktop and narrow layouts with fictional data. Update the route table, screen count, report, test commands and this checkpoint. The root .gitignore uses an allowlist. Add explicit exceptions for new reports and test scripts and review the staged diff.

For this release, push the reviewed source to **preview/mobile-refinement** and verify its remote SHA before updating **gh-pages**. Leave **main** unchanged. GitHub Pages serves **gh-pages** from its root. Build and test dist from the intended source commit. Compare against the latest release checkout, preserve CNAME and .nojekyll, and publish only generated client files. No DNS changes are needed for a regular release. Verify HTTPS, the new HTML and the versioned assets against dist after Pages finishes. Report source and release commits separately. A documentation-only update requires no site rebuild. Before a later release from main, check that it includes the mobile changes to avoid reverting them.
