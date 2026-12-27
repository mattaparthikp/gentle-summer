# gentle summer

**[Live v2.0.18](https://gentlesummer.com/)** · [Release source](https://github.com/mattaparthikp/gentle-summer/commit/9e16581) · [Pages deployment](https://github.com/mattaparthikp/gentle-summer/commit/ba8764d) · [Production handoff](HANDOFF.md)

In this branch, choose **The Town Square → Spare Seats** for the community ticket board or **My Notebook** for Travel, Finance, Experiences and Vouchers. Installed users can check **Profile → Settings → Update app**. Open [Savour](https://gentlesummer.com/#/restaurants) under Experiences → Dining. See the [meal and payment guide](#savour). The production source is on `feature/dining-diary`.

## Worth its keep · Earned back

On `feature/dining-diary`, open **My Notebook → Finance → Savings → Earned back**. Unlock Quiet savings or set a six-digit PIN. Track the value you get from things you already own. Your estimates help fill the private wishlist while Real savings stays separate. See [Money and savings](#money-and-savings) for examples.

## Spare Seats · community listings

**[Hyderabad](https://gentlesummer.com/seats.html#/seats/hyderabad) · [Bengaluru](https://gentlesummer.com/seats.html#/seats/bengaluru)**. Browse without an account. Choose **List tickets** to continue into the app and sign in. A verified account can post up to five offers per rolling 24 hours and close its own offers. Sellers supply a public Reddit username. The username is self-declared. Payments happen outside the app.

**Reddit imports remain off.** The access request was submitted. A seller linking to a Reddit profile is a community listing. An empty board is expected when nobody has listed tickets. See [board operations and approval status](cloud/SEATS.md).

The Drifted welcome screen offers **The Town Square** and **My Notebook**. The Town Square opens `blog.html` with a Spare Seats tab for `seats.html`. Both pages run without the notebook or account bundle. The public board fetches offers anonymously. Posting and reporting move into the account-enabled app. My Notebook opens Travel Home with the full dock. The wordmark on Travel Home and on either public page returns to the welcome screen. These links provide navigation only. Anyone with access to the device can open My Notebook. The built PWA includes both public pages. A raw .NET preview lacks the generated pages.

Open **Experiences → Spare Seats** or use `#/seats/hyderabad` and `#/seats/bengaluru`. The four dock destinations stay intact. Browse Movies, Theatres or Tonight and filter by date, price per seat, quantity, language, format, source or search. Last call means the next three hours. Times use India Standard Time. Listing details show an unverified seller contact or the original Reddit post. Public offers stay separate from personal records.

Run `node verify-seats.mjs --demo` after `npm ci` for a disposable local demo. The production database migration is installed. Use fictional listings locally. Alerts, payment handling, purchase imports and a moderation dashboard remain outside this release.

**Accounts and sync** on `feature/dining-diary`. See [setup and verification](cloud/README.md). The Supabase migration is installed. Sign-in checks Google provider availability on each attempt. Guest records stay local. Export JSON and save local documents separately before clearing site data.

**Drifted** is the Gentle Summer travel journal on `feature/dining-diary`. `#/travel` opens a full-screen welcome on every launch. Choose Personal for Home, then use Trips to manage journeys, Friends to keep track of travel companions and Timeline inside each trip to record memories. The app includes **Finance** in the dock. Open it to manage transactions, accounts and savings. Open **Experiences** for the cinema diary and **Vouchers** for your saved offers. Other planned modules show Coming soon. The previous v2.0.0 release is preserved on `version-2.0` at `c7f2a9f`.

The new client stores records in this browser, including when served by the .NET host. It preserves the same `marginalia.v1` document and IndexedDB photo store. The local SQLite API still exists separately.

## Start here for the handoff

**[Continue in a new chat](HANDOFF.md)** for the current branch, release checkpoint and verification steps. See [Travel](#travel) for a walkthrough and [Public deployment](#public-deployment) for the production procedure.

The application is called **gentle summer**. The solution, .NET namespace and local storage keys still use Marginalia. Keep those names stable so existing installations find their data.

| If you want to… | Start here |
| --- | --- |
| Continue development | Use `feature/dining-diary` for Savour, Travel, Finance, Experiences, Vouchers and the Private vault preview. Build the static client below for phone and offline testing. Commit source files only. |
| Try the public client | [Open gentle summer](https://gentlesummer.com/). Guest data stays in the current browser profile on that origin. |
| Record a travel expense | Choose Trip costs → Expense or enter a cost on a plan. Select who paid and who shares it. |
| Back up an installation | Profile → Settings → Export JSON. This includes private photos, notes and account data. Store the file securely outside the repository. |
| Check the installed version | Open Profile → Settings. |
| Build the next release | Fetch `origin/gh-pages`, run `node build-public.mjs --release` and test `dist` before publishing. |

Use `https://gentlesummer.com` consistently. The old GitHub Pages address, localhost and the custom domain each have separate browser storage. Switching addresses does not transfer any entries. Keep a JSON backup before moving data or clearing browser storage.

### Module reference

This branch includes the public blog, Spare Seats, Travel, Ledger, Net worth, Real savings, Earned back, Experiences, Vouchers and the Private vault preview. All remaining rows describe preserved v1 implementations.

The first six screens in the planned 25-screen reconstruction are Today, Tasks, Notes with Notebooks, Calendar, Watchlist and Net worth. App savings is an additional feature. Several other routes are previews. A route rendering successfully does not mean its business rules are complete.

| Route | Current scope | Main files under `Marginalia/wwwroot` |
| --- | --- | --- |
| `#/today` | Day timeline, overdue, waiting, blocked and upcoming chapters, quick capture, completion and Undo | `app.js` → `viewToday`, `daybook.css` |
| `#/tasks/all` | Task filters, dates, priorities, mentions, estimates, repeats, dependencies, steps, reminders, clipboard nudges | `app.js` → `viewTasks`, `parseQuick`, `bindTaskList`, `life.css` and `daybook.css` |
| `#/notebooks`, `#/notes` | Notebook shelf, tags, search, pinning, Markdown, interactive checklists and task links | `app.js` → `viewNotebooks`, `viewNotes` and `bindEditor`, `notes.css` |
| `#/referrals` | Account-specific credits, subscriptions, passes, purchases and app-wide coupons | `apps.js` → `viewReferrals`, `apps.css`, routing in `app.js` |
| `#/apps/bus` and `#/apps/hotel` | Travel catalogue, offer links, copied codes and local edits | First part of `apps.js`. Keep this separate from the personal savings records. |
| [`#/calendar`](https://gentlesummer.com/#/calendar) | Monday–Sunday schedule, next five tasks, overlapping meetings, reminder pins and half-hour bookings | `app.js` → `viewCalendar`, `calendar.css` |
| [Watchlist](https://gentlesummer.com/#/watch/movie) | Five queues, catalogue lookup, posters, cinema bookings, priority, episode progress, ratings and Undo | `app.js` → `viewWatch`, `watch.css`, `watch-shelf.css`, `cin-book2.css` |
| `#/vouchers` | Private wallet, app groups, category filters and expiry reminders | `voucher-wallet.js` and `voucher-wallet.css` |
| `seats.html` and `#/seats/<city>` | Public and in-app community listings, filters and seller contact | `spare-seats.js`, `spare-seats.css`, `cloud/seats.sql` |
| `#/restaurants` | Savour, dining out, orders, discounts and menu comparisons | `dining.js`, `dining.css` and `journal.js` |
| `#/experiences` | Film and theatre ratings, ticket reviews and personal rankings | `experiences.js` and `experiences.css` |
| `#/travel` | Trip list, stays, transport, places, day timeline, account payments and photo journal | `drift.js`, `drift.css`, `travel.js`, `travel-art.js`, `travel*.css`, `journal.js` and `travel-costs.js` |
| Watched | Partial catalogue | `app.js` and related styles |
| Cinemas, restaurants and grocery | Partial entry and integration flows | Corresponding JS and CSS in the web root |
| `#/accounts` | Seven account types, net balances, scheduled interest and EMI entries, repayments, due dates and account corrections | `finance-studio.js` and `finance-studio.css` |
| `#/money`, `#/finance`, `#/money/YYYY-MM` | Illustrated daily balance, expenses, income, transfers, discounts, filters and monthly budgets | `money.js`, `finance-studio.css` and the account helpers in `journal.js` |
| `#/money/reserve` | Real savings and the PIN entry for Earned back | `savings.js`, `earned.js`, `finance-studio.css` |
| Subscriptions, assets and Plate | Finance previews. Full subscription rules remain incomplete. | `app.js` → `financeView`, `finance.css` and screen styles |
| `#/vault` | Device-only encrypted vault preview. Use test data pending review. | `private-space.js`, `vault/ui.js`, `vault/style.css` |

### Private vault preview

Introduced in [v2.0.13](https://gentlesummer.com/#/vault). Installed v2.0.12 users can select **Profile → Settings → Update app**. The compact cards show a lock while the vault is closed and a checkmark when unlocked.

Open **Profile → Private vault** or **Finance → Accounts → Private vault** on the built HTTPS client or localhost. Use test records until independent security review. The raw .NET development page does not embed the isolated vault.

- Create a separate passphrase of at least 16 characters. There is no reset or server recovery. Use a strong unique passphrase and store it safely outside the app.
- Save logins, bank details, credit cards and private notes. Names and the last four digits appear only inside the unlocked vault. Never store PINs, card security codes or one-time codes. A copied value can remain in clipboard history.
- Choose **This is mine** on a card or account to link it to a compatible Finance record. You can create a generically named account with an opening balance or amount owed. Rename that account in Finance. Its balance follows ledger postings, with no external banking connection. Removing an item leaves Finance intact.
- Use **Save encrypted backup** before clearing site data or switching devices. Restore from the setup screen of a profile without a vault. Guest and signed-in accounts each have separate vaults. The regular JSON export, Google sync, shared itineraries and guest migration all exclude the vault. Signing out leaves the encrypted vault on the original browser. Old backups still use the passphrase active at export.
- Lock before handing over your device. Leaving the section, hiding the tab or two minutes of inactivity discards the session and unfinished edits.

See HANDOFF for the trust boundary and tests.

### Tickets and receipts

In a trip, use **Plan → Tickets & receipts** to add files or see them together. Attach a document to a specific stay, ride, ticket or other entry from that entry's editor. Remove these files from the same editor. Finance can open attachments on a linked Travel transaction. Independent ledger entries accept their own files.

The app copies PDFs, JPEGs, PNGs and WebP images up to 20 MB each into IndexedDB for this browser and account. Open a file to zoom, page through a PDF or save a copy. Keep the original somewhere safe. Clearing site data or losing browser storage can erase attachments. A different browser, installation or phone may have a separate store even when signed in to the same account.

Only random attachment IDs travel in the private notebook and its JSON export. Another device displays an unavailable notice. Shared trips omit the IDs too. **Journal photos still sync** with the private notebook. Use the attachment control for confidential receipts. Run `node verify-documents.mjs` after building to check local storage and the offline viewer.

### Public blog

[Offers and guides](https://gentlesummer.com/blog.html) and each article render as independent HTML. Anyone with the link can read them without opening the private notebook. Travel → Profile → Settings links to the index. On Travel Home and each trip’s Plan tab, tap the underlined question to change what you’re planning. The adjacent link opens matching posts. The five category pages work offline with the installed app.

To publish a post, prepend an entry to `blog/posts.json` using the existing example. Choose Offer, Referral or Guide. Use a permanent lowercase slug, topics, the date last checked, a summary, steps, a note and official HTTPS sources. For Travel posts set a brand-free question such as “Booking a hotel?” and a short title ending. Include at least one specific topic such as `Bus tickets`, `Hotels`, `Movies`, `Dining` or `Activities` to appear in the corresponding offer lists. `travelTopics` in `blog/render.mjs` defines additional accepted tags. Introduce the provider and eligibility in the summary and benefit. The optional art field names a trusted SVG in `blog/`. For referrals, disclose the publisher benefit in both the summary and disclosure. New records are public after a static build and release. Never add account details, credentials or booking references. Recheck offers regularly and update expired posts and their topic labels.

Run `node verify-blog.mjs` on the built client. When removing posts, use clean build output and remove obsolete HTML from the Pages worktree.

### Vouchers

The bottom bar always opens Travel, Finance, Experiences or Vouchers. Use the top links to browse Home, Trips and Friends in Travel, or Ledger, Accounts and Savings in Finance.

Under **Vouchers → Add offer**, enter the app or brand, pick one or more categories and choose percentage off, flat discount, gift voucher or a custom description. Codes, expiry dates, minimum spend, percentage caps and notes are optional. Avoid storing passwords or payment PINs. Codes are readable in the notebook and JSON exports.

Select a category to see every matching app and its codes. Search by name, terms or code. Tap the code to copy. Tap the offer to edit, delete or mark it used. Uncheck **Mark as used** to restore it. Copying and marking used have no effect on account balances or Finance discounts.

The dot in the bottom bar and **Soon** filter highlight active offers ending within seven days, including today. Reminders are in-app only. The final date counts as a valid day in the device's local time. Used and expired offers stay available in their own lists.

Travel and Experiences link to saved travel and movie offers. Expand the matching offers in a transport, stay, meal, activity or movie ticket form to copy a code without leaving the editor.

### Experiences

Choose **Experiences** in the bottom bar. **Log a visit** records the film, theatre, date, separate one-to-five-star ratings and optional notes. **From your tickets** offers unreviewed cinema visits through today, including paid Travel tickets. Films and Theatres show average scores across visits. Expand a row to review each visit and tap a ticket to edit or delete a rating. Ratings never change payments. Removing a booking leaves the saved review in the diary.

Reviews live in the private notebook and JSON exports. Signing in syncs them alongside the other records. Shared itineraries exclude ratings and notes. The install icon offers the system prompt where supported or platform instructions. Select your name or Profile at the top to reach Settings.

### Savour

Choose **Experiences → Dining → Log a meal** or open `#/restaurants`. The Plate shortcut opens the same view. Choose **Dining out** for visits or **Ordering in** for delivery.

1. Pick **Dining out** or **Ordering in**. Enter the restaurant, area, date, dishes and ratings. Choose a payment account or leave the expense unlinked. A blank bill uses the dish total. For a single total, leave dish prices blank and enter the original bill including taxes and fees.
2. **Dining out** accepts rupees off, a percentage or your payment. Choose District, Swiggy Dineout, EazyDiner, Zomato or enter a source. An ₹800 bill with 20% off records one ₹640 Food expense and ₹160 toward virtual wishes.
3. **Ordering in** supports Swiggy, Zomato, Ownly and custom platforms. Enter **You paid** or **App discount**. Savour holds the last amount you entered and calculates the other. Use **Your edge** for any additional reduction you earned beyond coupons. Leave it blank for a regular offer.
4. Under **In the bag**, turn on **Compare restaurant prices** for optional menu prices. Use the same portions and quantities in both columns. Leave an unknown price blank. You can fill it in later by editing the order.

**What did ordering cost?** An ₹80 dosa on the app and ₹50 on the menu shows ₹30 more in the app. If your final payment is ₹60, you paid ₹10 above the menu price. Find both comparisons in the receipt and **Savings**. Filter by month or search for an app. App vs restaurant uses dishes with both prices, before fees and discounts. Paid vs menu includes only orders with both prices for every recorded dish. Enter all the dishes for this comparison to be meaningful. It includes any fees and discounts reflected in your payment. Restaurant prices never change the bill or create wishlist credit.

For an ₹800 order, enter ₹600 paid and ₹50 under **Your edge**. Savour calculates ₹150 from the app. The receipt shows ₹200 off, Finance charges the account ₹600 once and only ₹50 advances your Quiet savings wishlist. **View wishlist** opens the PIN prompt. Wishes fill in priority order. No money moves to Real savings. The order breakdown is visible in your personal notebook, while wish names stay behind the PIN.

- **Meals**, **Places**, **Dishes** and **Savings** share search and month filters. Once you have orders, filter by **Dining out** or **Orders**, or search for an app. Savings shows how much came from offers and how much came from your edge.
- **Order again** starts a fresh entry with the same restaurant, app, account and dishes. Fill in new prices and ratings. **Eat here again** suggests dishes rated four stars or more at the branch.
- Food vouchers can calculate a capped offer. Check the receipt and mark the voucher used separately in Vouchers.
- Choose **Already in Finance** to review an existing payment. Edit trip payments in Travel. **Remove review only** keeps the expense and its savings split. **Delete meal & expense** reverses the payment and removes the associated wishlist credit. Attached files stay on the device.

Run `node build-public.mjs` and `node verify-dining.mjs` for a local test. Point `DINING_SHOTS` at an existing directory to capture fictional examples.

### Maps and place search

The live maps feature uses no API key, billing account or Google SDK. Run `npm ci` and `node build-public.mjs` in a clean checkout, then serve `dist` on localhost. The build bundles Leaflet with its license. The raw .NET client can still use links and route estimates without the bundled map.

1. In Travel, select **Find a place** on a stop, enter a name and city, then tap **Search**. Confirm a result before saving. For a ride, find the departure and arrival separately. Manual pins under **Location & notes** also work. Savour and the cinema diary support restaurant and theatre searches. Spare Seats has an external theatre link.
2. In **Trips → Timeline → Map day**, numbered pins follow the day's schedule. Dashed lines show direct connections. Choose **Estimate drive** for the road route, time between each stop and the day total. **Save drive times** keeps those estimates available offline. Saving can replace manual distances, so close the sheet to keep them instead. A route calculation never changes Finance, scheduled times or order.
3. Estimate a whole day with 2–25 pinned stops. For longer days, missing pins or days containing a scheduled flight, bus or train pair, use individual connectors. Times exclude live traffic, visits, breaks and parking. Only saved figures and pins are available offline. Recalculate online for the road shape.
4. **Google Maps** opens externally with the chosen location or ordered route via [Maps URLs](https://developers.google.com/maps/documentation/urls/get-started). Long routes split into overlapping sections with at most three intermediate stops per link. Support for waypoints depends on the receiving app. For a single leg use its connector.

**Light personal use only.** The new search sends a submitted query to the [Photon demo](https://github.com/komoot/photon#demo-server), intended for occasional use. The older pin finder uses [Nominatim](https://operations.osmfoundation.org/policies/nominatim/). No online autocomplete or batch lookups. Opening a map requests visible [OpenStreetMap tiles](https://operations.osmfoundation.org/policies/tiles/) for the area. Do not prefetch or package tiles. Estimates send coordinates to the [OSRM demo](https://github.com/Project-OSRM/osrm-backend/wiki/Demo-server) for noncommercial use. Keep attribution and request limits intact. Browser throttling does not enforce a global quota across devices. The demo services may be unavailable. Switch to approved infrastructure before wider distribution. Never submit private addresses to public search. Only following the external link sends a location to Google Maps.

### Travel

Select **Personal** then **Trips → New trip**. Add a destination, choose one to 366 days and pick a cover photo. Dates and a budget are optional.

- **Home** lists upcoming and active destinations. **Trips** lists all destinations. Use the heart inside a trip to add it to **Saved**. **Past** includes finished dates and trips marked Past. **Trips → Ideas** shows templates, where each destination prefills an editable form. Only Create trip saves a trip. Tap the camera on a trip cover to upload a photo, adjust the vertical crop and preview the overlay. Edit lets you switch back to a built-in cover.
- **Plan** groups stays, transport and places. Record check-in and check-out, departure and arrival, ticket details, meals, addresses and notes. Tap a row to edit it. The checkbox marks completion independently of payment.
- **Add ride** lets you choose Bike taxi, Cab, Bus, Auto, Flight, Train, Bike share or Other. The form adapts to the mode, with details such as a vehicle number, boarding bay, gate or platform. Older rides open as Other until you choose a mode. In time fields, you can type the hour and tap a minute shortcut or AM/PM without leaving the input.
- **Timeline** connects every day and its stops in time order. Tap a day heading to jump to another day. Add a stop directly on its day or move an unscheduled item there. The planner and timeline share the same entries.
- **Distance** appears between consecutive stops. Use Location & notes to add a pin or tap the connector to enter kilometres. Two pins give a straight-line estimate offline. Find sends a search to OpenStreetMap Nominatim. Driving km sends the two coordinates to OSRM. Both online services are optional. Driving results are estimates and can differ from the actual journey.
- **Paid less?** appears after entering a positive paid amount. Enter the usual price and optionally how you saved. Splits use the paid amount. Personal payments include a comparison in Finance and count once toward wishlist progress. Discounts on a friend’s payments stay with the trip.
- **Paid by you** posts a positive amount once to Money on the payment date. A friend’s payment never charges your account. Changing the payer reverses any previous posting first. Choose an account or create a bank account with its pre-payment balance. The app updates its local records only. A credit card payment for a purchase increases outstanding debt. An **Estimate** leaves all balances unchanged. Editing or deleting the plan, switching to Estimate or deleting the trip reverses the linked posting. Trip costs lists all expenses, including standalone purchases that have no timeline stop.
- A movie marked Paid adds a cinema visit. If the trip has a date it also adds a Watchlist booking. Moving the trip changes the show date while preserving the expense date. Earlier trip notes and costs remain available as unscheduled entries and estimates.

- **Friends** inside a trip manages the travellers who can pay and share expenses. The main Friends screen groups trips by name. Select a name to add or replace a portrait. Initials appear until a photo is supplied. Names are local labels. This feature sends no invitations.
- **Trip costs** shows the total paid, budget remaining, estimates, individual payments and shares, and who owes whom. Everyone splits recalculate when the group changes. Choose people to split equally among a fixed subset. Each extra paise goes to one participant in list order. The suggested transfers are informational and never move money.
- **Photos & notes** opens from the camera on each day. Find older entries under **Profile → Settings → Trip photo archive**. Add text or up to 12 photos per entry. Select the story to edit it, or a photo to enlarge it or set it as a cover. Deleting a trip also removes its memories and reverses its payments.

#### Travel photos and backups

Images are stored locally in IndexedDB as JPEG copies up to 1440 pixels on the longer side. Keep originals separately. Browser storage limits apply. Export JSON before clearing site data, switching devices or installing into a separate browser profile. Import replaces the current notebook. Use an empty profile or export your current data first. There is no automatic cloud sync.

#### Travel assets

The visual reference is [Drifted](https://dribbble.com/shots/26320810-Drifted-Travel-Journal-App-Design). The static build bundles Source Sans 3 Latin variable from [Fontsource](https://fontsource.org/fonts/source-sans-3) under the [SIL Open Font License](Marginalia/wwwroot/travel-source-sans-3-license.txt) and eleven photos under the [Unsplash License](https://unsplash.com/license). The welcome sky, Fuji and Santorini artwork were generated for this build. Travel loads all assets locally for offline use.

Photo sources · [Dusk](https://images.unsplash.com/photo-1500534314209-a25ddb2bd429) · [Isle](https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff) · [Coast](https://images.unsplash.com/photo-1573790387438-4da905039392) · [City](https://images.unsplash.com/photo-1596176530529-78163a4f7af2) · [Sky](https://images.unsplash.com/photo-1530789253388-582c481c54b0) · [Hills](https://images.unsplash.com/photo-1559628233-100c798642d4) · [Lake](https://images.unsplash.com/photo-1501785888041-af3ef285b470) · [Palms](https://images.unsplash.com/photo-1593693411515-c20261bcad6e) · [Peaks](https://images.unsplash.com/photo-1544735716-392fe2489ffa) · [Temple](https://images.unsplash.com/photo-1537996194471-e657df975ab4) · [Falls](https://images.unsplash.com/photo-1517760444937-f6397edcbbcd)

### Architecture and data flow

The active entry point is `Marginalia/wwwroot/index.html`. `journal.js` handles navigation, settings, payment posting and local persistence. `travel.js` owns the travel screens, `drift.js` manages photos, and `travel-art.js` lists covers and ideas. The previous app shell and its style sheets are absent from the public build. Use a clean output directory when switching branches.

### Previous application architecture (archived)

- `Marginalia/Program.cs` starts the ASP.NET Core minimal API, creates the schema on first run, serves `wwwroot` and falls back to the SPA shell. `Marginalia/wwwroot/index.html` is the entry point. The hash selects the screen. Preserve the CSS and script order when integrating another screen.
- `app.js` owns boot, settings, shortcuts, import/export, storage and routing. `render0` reads the hash, sets Life or Finance mode, calls the view and updates the sidebar. A view typically replaces the contents of `#main` and binds handlers. The app uses browser JavaScript with no bundler. Use the existing escaping helper for user text.
- `styles.css` supplies paper, ink, surface, line, accent and typography variables for both themes. Prefer the existing page, button, card, label and picker patterns. Scope new rules to the screen. Shared selectors and keyframe names can affect other screens. Native form controls remain the source of truth for `pickers.js`.
- `Data/Models.cs` and `Data/AppDbContext.cs` define storage. `Endpoints/ApiEndpoints.cs` serves the API. The UI reads and writes one JSON document in `AppState` under key `main`. Separate note, task and import endpoints use different tables. Do not use those endpoints to restore the SPA.
- On local boot, the client reads `marginalia.v1` then requests `GET /api/state`. A successful server document takes precedence. A 204 initializes the server from the local state or samples. A failed initial request leaves the tab in local-only mode. Export changes before refreshing if the server was unavailable.
- Local saves debounce for 150 ms. The client writes the browser cache before sending the entire JSON document to `PUT /api/state`. Writes queue within one tab. Other tabs observe browser storage events. There is no version check, conflict resolution or account isolation on the server. Avoid concurrent edits on separate devices.
- `normalize` supplies defaults for older exports. Add optional fields with safe defaults, preserve unknown fields and read old data before assuming a collection exists. `EnsureCreatedAsync` does not upgrade an existing SQL schema. A relational change needs a migration and recovery plan.
- The local database defaults to `Marginalia/marginalia.db`. Use the `ConnectionStrings__Marginalia` environment variable to point tests or a separate development instance at another SQLite file. Keep the database, WAL files, exports, environment variables, certificates, screenshots and downloaded photos out of Git.

### App savings data contract

`db.referrals[]` contains apps. Each app owns `accounts[]` and optional `coupons[]`. Each account owns `purchases[]`, opening `credit` and optional `credits[]` and `passes[]`. A purchase links to a coupon by `couponId` and a pass by `passId`. Balance and ride counts are derived from the linked purchases. Editing the offer must preserve the actual historical discount.

| Quantity | Rule |
| --- | --- |
| Money | Integer paise internally. Display in INR. A percentage rate of 10% is stored as 1000 hundredths of a percent. |
| Wallet left | Opening credit + later credits − wallet amounts used |
| Purchase savings | Wallet used + coupon or other discount + actual pass discount |
| Paid | Original purchase prices − purchase savings + pass fees |
| Net savings | Purchase savings − pass fees |
| Rides left | Ride limit − linked purchases. A blank limit allows unlimited rides. |
| Eligibility | Start and expiry dates are inclusive. A coupon belongs to the app. A pass belongs to one account. |

For a ₹750 fare with ₹200 wallet credit and ₹75 pass savings, the fare paid is ₹475. If the pass cost ₹99, all-in spending is ₹574 and net savings are ₹176. Credit received but still unused does not increase savings.

### Suggested next work

1. Agree on one screen per branch and use the status reports below to identify gaps. Replace the corresponding `STUB` sections incrementally. Preserve App savings when updating the Apps catalogue and retain the shared mobile rules at the end of `calendar.css`.
2. For changes shared by Today and Tasks, test both screens. For note promotion, verify only unchecked lines become tasks and the backlink survives reload. For savings, test a second SIM and a second app.
3. Before adding hosted sync, design sign-in, per-user data ownership, authorization on every API, durable storage, backups and conflict handling. Keep the current .NET service on loopback. Review the dependency warnings and CSS parity notes in [rebuild notes](rebuild-notes.md).
4. Include routes tested, screenshots with fictional data, data shape changes and known limitations in each pull request. Never upload a real backup as a fixture.

## Public deployment

The static client uses Supabase for authenticated accounts. It starts with empty collections and shows the storage notice under Profile → Settings. The build script copies only the shell and its referenced CSS and JS with content-based cache keys. A changed asset count or boot boundary needs review.

Run from the repository root with a modern Node.js installation, Python 3 and the test prerequisites listed below.

```sh
node build-public.mjs
node verify-travel.mjs
node verify-maps.mjs
node verify-experiences.mjs
node verify-vouchers.mjs
node verify-finance.mjs
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Open [the static preview](http://127.0.0.1:8080/). Check that two separate browser profiles have independent entries and that reloading retains edits. Only the generated `dist` contents belong on the hosting branch. Never use the repository root, the project directory or a local database as the public web root.

GitHub Pages serves the root of `gh-pages` at [gentlesummer.com](https://gentlesummer.com/). The v2.0.18 release was built from `9e16581` on `feature/dining-diary`. See the [board runbook](cloud/SEATS.md) before making any database changes. Keep `main` unchanged. Only the generated client belongs on `gh-pages`. Publishing the source branch alone leaves the live site unchanged. Use a clean source checkout and a separate release worktree. The following commands assume the canonical repository is `origin` and the release branch already exists.

Every production push needs a new version, including a rollback. The release build reads the previous version from the fetched `origin/gh-pages` and increments the patch number, with a major increment to `v2.0.0` after `f2bbb3a`. Rebuilding against the same Pages parent produces the same number. The version travels with the cached HTML, so Profile → Settings shows the running version even offline. Plain `node build-public.mjs` produces a preview label and the .NET client shows Dev.

The production branch has a `CNAME` file containing `gentlesummer.com`. GoDaddy manages DNS. The four A records at `@` point to `185.199.108.153`, `185.199.109.153`, `185.199.110.153` and `185.199.111.153`. The `www` CNAME points to `mattaparthikp.github.io`. A normal code release needs no DNS changes. For a fork, use a separate Pages address and leave the production domain on the canonical repository.

```sh
git fetch origin
git switch feature/dining-diary
# Check that the reviewed source commit has been pushed before release.
git status --short
git rev-parse HEAD
# Set GS_SUPABASE_URL and GS_PUBLISHABLE_KEY per cloud/README.md.
npm ci
npx playwright install chromium
node verify-cloud.mjs
git worktree add --detach ../gentle-summer-release origin/gh-pages
node build-public.mjs --release
node verify-blog.mjs
node verify-documents.mjs
GS_PREVIOUS=../gentle-summer-release node verify-update.mjs
node verify-vault.mjs
node verify-travel.mjs
node verify-maps.mjs
node verify-experiences.mjs
node verify-vouchers.mjs
node verify-finance.mjs
node verify-earned.mjs
node verify-dining.mjs
node verify-seats.mjs
rsync -av --delete --exclude=.git --exclude=CNAME dist/ ../gentle-summer-release/
git -C ../gentle-summer-release add -A
git -C ../gentle-summer-release diff --cached --stat
```

Review the staged files, keep any configured `CNAME`, and check that no API, database or local state is included. Confirm the new version in dist/index.html. If Pages advanced, fetch again and rebuild from the new Pages parent before publishing.

```sh
version=$(node -p 'require("fs").readFileSync("dist/index.html","utf8").match(/<meta name="app-version" content="(v[0-9.]+)">/)[1]') || exit 1
git -C ../gentle-summer-release commit -m "Publish gentle summer $version from $(git rev-parse --short HEAD)"
git -C ../gentle-summer-release push origin HEAD:gh-pages
git worktree remove ../gentle-summer-release
```

To roll back a release, restore the previous app changes on the source branch while keeping the versioning code. Run the release procedure again so the rollback receives a new number. Check HTTPS, the storage notice and a fresh browser profile after deployment. Domain DNS, mail routing and certificate provisioning are separate from the source branch.

### Money and savings

Choose **My Notebook → Finance**. The top links switch between Ledger, Accounts and Savings. The same notebook and account balances appear across both sections. Select **Accounts → + Account** to record a starting balance. On opening Finance, existing loan and card schedules catch up on interest and any enabled automatic instalments in the local records.

Add movie tickets in Travel only. Existing standalone movie purchases remain editable. Trip payments have a single editable source. Tap a linked row and use **Edit in Travel** to change its price, date, payer or split.

Use **Expense** or **Income** below the balance. Enter the amount and a name or category, check the date and account, then save. Category suggestions are editable. Choose **Paid less?** on an expense to add the usual price and an optional note. For a ₹100 item bought for ₹80, enter ₹80 under Paid and ₹100 under Usual price. Spending and the account change by ₹80. Discounts shows ₹20. These comparisons are visible in Money and count once toward virtual wishlist progress.

Tap a transaction to edit or delete it. Undo is available immediately after deletion. Changing the account, amount or direction reverses the original posting first. The two-arrow button records a transfer between accounts, or to or from Outside. Transfers change balances and appear in history but stay out of income, spending and budgets. The app records movements and never initiates payments.

The arrows beside **Ledger** change the month. Monthly balance equals income minus ledger spending. Drag across the chart, hover with a mouse or use the arrow keys to read the balance on a particular day. The boat and sun move with the selected date. In dark mode the sun becomes a moon. The line shows the balance, with the exact amount in the readout. The **Spending** bar shows the three largest categories and leaves the remaining share uncoloured. Select the tile to see all categories, then tap a category to filter the list. Search matches the name, category, account or amount within the selected month. Use **View all** for older rows.

Tap **Budget** to set a monthly limit. Leave Category blank for the whole month. The **Budget** tile shows the limit, percentage used and amount left or over. A whole-month limit takes priority. With only category limits, the bar measures spending in those categories against their combined limits. Tap a saved limit to change or remove it. Older recurring limits still apply unless overridden for that month.

**Real savings** tracks money already set aside through manual deposits and withdrawals. Recording a discount never creates a deposit.

Comparisons saved in the private book, including older comparisons, keep their paid amount and discount out of the dashboard. Their usual price appears in spending, budgets and the ledger. Accounts always use the amount paid. Saving a visible comparison from the private editor moves it to that book.

The private wishlist uses virtual progress. Discounts and value from use fill open wishes in order. Reordering redistributes that progress. Marking an item bought consumes its share of virtual progress. Enter any actual expense separately. Removing a wish releases progress. Removing a comparison restores the actual price in Money. Previous set-aside marks are retained as history and never create deposits.

**Earned back** is the third tab of Quiet savings. The shortcut in Savings reveals no totals. A one-off saving works even if you have no idea what your car cost.

- Tap **Log use**, enter the avoided expense and its value, and optionally attach a trip. Skipping a ₹200 cab adds ₹200. Enter ₹50 for fuel and the value becomes ₹150. A trip link lets you reopen the itinerary. Running cost here is an estimate only. To record the actual petrol receipt, leave this field blank and use **Log cost** on the car.
- Tap **Add item**, enter the price paid and choose **Fixed per use** or **Custom each time**. You can also start with a copy of an expense, a celebrated wish or an older Kept purchase. Check the prefilled price. A wish supplies its target, which may differ from your receipt.
- For a ₹4,000 mixer, set **Fixed per use** to ₹40 and log one use to see ₹3,960 left and 99 more uses at that rate. Use the count field to log several uses on one date. Each use keeps its own value and running cost. Changing the default leaves your history intact.
- For a car you already track, open **Edit item → Custom each time → Save changes**. Past drives keep their recorded values. Each new drive starts with a blank amount. Enter ₹850 for a cab you skipped and ₹250 in running costs to earn ₹600 toward the car and your wishlist. The card shows the amount left to recover and the average net value per use. You can switch back to a fixed value anytime.
- **Repeat** prepares one new use for today. For custom items it copies the note and trip and leaves both amounts blank. For fixed items it copies the previous details. Review the trip and cost before saving. **Edit** can assign a one-off saving to an item later. The wishlist counts it once. Avoid entering the same benefit as both a purchase discount and a use.
- When the net value reaches the purchase price, the card shows the date it paid for itself. Further uses count as extra value. Removing an item removes its use history and cost links after confirmation. Ledger expenses stay intact. Edits and removals recalculate the date and wishlist, including any shortfall on wishes already celebrated.

**Operating costs**. In the branch build, choose **+ Log cost** on a tracked item to record a bill for petrol, service, repairs, insurance, electricity or supplies.

- Choose **Pay from**, enter the amount, date and Ledger name, then tap **Save expense**. A ₹5,000 petrol bill records one ₹5,000 expense, reduces the selected bank balance or increases card debt, updates daily and monthly figures and counts against the budget. Fuel defaults to Transport. Open **Category & receipt** to change the category or attach a local receipt. Choosing **No account** still records spending. The app only updates your records.
- If you already entered the bill, choose **Link** in the Ledger list. The amount and account come from the existing transaction. Older costs labelled **Unposted** remain estimates until you explicitly link or post them.
- Edit an ordinary expense from either screen. The Ledger editor also handles price comparisons. Expenses managed by other sections keep their original editors. **Unlink from item** keeps the payment. **Delete expense from both** reverses the account entry. Ledger deletion and Undo are reflected in payback.
- The name you enter is visible in Ledger. The item link, payback and wishlist remain inside the private book.
- Count a cost once. If you log full petrol receipts, leave fuel out of the running cost on each drive. For old trips that already include fuel, edit the estimates first or log only the remaining expense. The app checks for likely duplicates but cannot match every manual entry.
- With a ₹20,00,000 car, ₹30,000 of avoided fares less ₹25,000 of petrol leaves ₹5,000 recovered and ₹19,95,000 to go. A ₹3,500 service reduces the net to ₹1,500. Cost per use includes the price paid and all operating costs divided by total uses.
- A later repair may reopen a paid-off target. If net value falls below zero, the shortfall stays with that item until future uses cover it. Only positive net value contributes to Quiet savings. Virtual progress never creates a deposit. Only actual transactions affect account balances.

Long-press **Ledger**, tap it three times or focus it and press Shift+Enter to open the private view. It uses a local PIN screen lock. Data in browser storage, exported JSON and the local development database remains readable. Protect your device and backups. There is no PIN recovery service.

### Install on your phone

1. Open [Gentle Summer](https://gentlesummer.com/) online. If you already have entries, save a backup through **Profile → Settings → Export JSON** first.
2. On iPhone, use Safari’s Share menu and choose **Add to Home Screen**. On Android, tap the install icon in the header or use Chrome’s **Install app** or **Add to Home screen**.
3. Open the new icon online once so the app can cache its files. Check your entries. If the installed app starts empty, use **Import JSON** under Profile → Settings to restore your backup. Import replaces the current data.
4. Open **Money** and tap **Expense**. Enter a name and positive amount, check the date and account, then tap **Add expense**. Confirm the row appears. If saving fails, keep the form open, free storage and retry. Use the month arrows to see older transactions.

Use the same installed app each day. Guest entries stay on that device in its browser storage. Private browsing, clearing site data, storage eviction or uninstalling may lose them. Keep regular JSON backups. If signed in, wait for Synced before clearing site data. The app shell and ledger work offline after setup. External catalogues, map tiles and remote images still need connectivity.

### Data boundaries

A different browser, cleared site data, a switch from localhost to the hosted domain or a domain change can make existing entries unavailable. Export on the old origin first. Import only a trusted backup into a profile you intend to replace. Browser storage is readable by scripts on the same origin. It is unsuitable for secrets or sensitive financial records. The app still contacts external catalogue, image and mapping providers for selected features. See [integration details](04-integrations-status.md).


## Run locally with SQLite

Install the .NET 10 SDK, then run these commands from the repository root.

```sh
cd Marginalia
dotnet run --launch-profile http
```

Open [localhost:5182](http://localhost:5182/). The first launch creates a local database with sample data. The app requires no frontend build or API keys.

Keep the server local. It has no sign-in or user separation. Everyone with access to the server shares its data. The Vault is unfinished. Do not enter secrets. Catalogue and map views can send titles and locations to external services.

## Work on a branch

Fork this repository on GitHub, then replace YOUR-USERNAME with your GitHub username.

```sh
git clone https://github.com/YOUR-USERNAME/gentle-summer.git
cd gentle-summer
git remote add upstream https://github.com/mattaparthikp/gentle-summer.git
git fetch upstream feature/dining-diary
git switch --no-track -c feature/my-change upstream/feature/dining-diary
```

After editing, review the changes and push your branch to your fork.

```sh
git add -p
git status
git commit -m "Describe the change"
git push -u origin feature/my-change
```

Add new files by name before committing. Open a pull request against `mattaparthikp/gentle-summer` on `feature/dining-diary` for v2. Collaborators cloning the canonical repository directly can use `origin` instead of `upstream` in the fetch and switch commands.

## App savings

Open [Finance → App savings](http://localhost:5182/#/referrals) or use the App savings link on Apps. Add an app and a separate account for each SIM. Use nicknames or the last four digits since your entries are part of the shared document, local cache and exported backups. Keep passwords and one-time codes out of this tracker.

Each account has its own Credits and Subscriptions sections. Existing wallet totals carry over as opening credit, including any already spent. Use Add credit for each new referral, bonus or cashback. Credit history shows the source, amount and date. The available balance is opening credit plus new credits less wallet use across purchases.

Use Add pass for a subscription. Record the fee, validity dates, discount per ride in rupees or percent, optional ride limit and terms. Each linked purchase uses one ride. Only passes valid on the purchase date with rides left are offered. Adjust the suggested discount for caps or exceptions. Deleting a purchase returns the ride and wallet credit. Paid includes pass fees. Net savings subtracts those fees from redeemed savings. No automatic renewal is assumed.

 Log each purchase at the original price, with wallet credit used and any separate discount excluding the pass discount. An unused bonus stays in the wallet. Only redeemed credit and discounts count as savings. Edits and deletions recalculate totals. Purchases here do not create transactions in This month.

Coupons belong to the app and can be saved before adding an account. Enter the code, optional terms and expiry date. The earliest expiry appears on the app card. Codes remain valid through the date shown. Mark used and Restore handle purchases recorded elsewhere. To log savings, select a coupon when recording a purchase and enter the actual discount including the coupon once. A linked coupon becomes available again if the purchase is deleted or the code is removed, provided it is still valid. Each code is treated as single-use per app.

The custom App savings module is at the end of apps.js and apps.css. Preserve it and the Apps link when replacing the travel catalogue preview. The router adds the Finance link at startup.

## Current checkpoint

The mobile refinement updates the existing six reconstructed screens and the Money preview. The header includes a theme toggle. Buttons and fields use 6px corners and larger panels use 10px corners. Straight ledger rows, thin dividers and a three-colour rule carry through the phone and desktop layouts. The original serif headings, italic Daybook summaries and monospaced labels use compact sizes on phones. Shared styles and dock behaviour live in `Marginalia/wwwroot/mobile.css` and `mobile.js`.

The update retains the existing storage keys and data format. Open **Profile → Settings → Update app** to check for a new release. The installed version appears beside the button. Keep Settings open during the check. When the new offline files are ready, the current window reloads on the same screen. For versions before v2.0.12, open the app online, let it download the update, close all Gentle Summer tabs and installed windows, then reopen it once. Avoid clearing site data. Entries made on a separate preview domain remain there.

See the [Net worth report](03-finance-net-worth-status.md), [Watchlist report](03-watch-status.md), [Calendar report](03-calendar-status.md), [Notes and notebooks report](03-notes-status.md), [Tasks report](03-tasks-status.md), [Today / Daybook report](03-today-daybook-status.md), [integration report](04-integrations-status.md) and [rebuild notes](rebuild-notes.md) for implemented behavior, upcoming screens and known issues. The picker startup exception is intentional for source parity. The older README under wwwroot describes a previous version.

## Browser checks

The tests require Node.js, npm, the sqlite3 CLI and the .NET 10 SDK. From the repository root run

```sh
npm install
npx playwright install chromium
cd Marginalia
dotnet build
node ../verify-pickers.mjs
node ../verify-daybook.mjs
node ../verify-tasks.mjs
node ../verify-notes.mjs
node ../verify-calendar.mjs
node ../verify-watch.mjs
node ../verify-referrals.mjs
node ../verify04.mjs
node ../verify04-app.mjs
node ../verify04-extra.mjs
cd ..
node build-public.mjs
node verify-travel.mjs
```

The integration checks simulate external responses and use isolated test data.
