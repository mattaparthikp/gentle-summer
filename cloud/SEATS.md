# Spare Seats · production operations

**Community listings launched in v2.0.15.** [Hyderabad](https://gentlesummer.com/seats.html#/seats/hyderabad) · [Bengaluru](https://gentlesummer.com/seats.html#/seats/bengaluru). Public opens `blog.html`, then `seats.html`. Inside Personal, Experiences → Spare Seats opens the last city selected on this device. Share links append the offer UUID. Public browsing omits account credentials. Posting and reporting require sign-in through the app.

- Production already has `seats.sql` from `9b63d8a`. It created `seats.offers`, `seats.reports` and the board and refresh functions. Do not rerun the migration. Keep `seats` outside the exposed schemas. Only the service role can invoke `gs_seats_refresh`.
- At deployment both city feeds returned HTTP 200 and zero offers. On the public board, **0 offers** with an update time indicates a successful read. **Listings unavailable** means the request failed. Check connectivity and the `gs_seats` browse response before changing configuration. The UI refreshes every minute while visible and clears listings offline.
- **No scheduled deletion.** The browse query returns open offers with a future showtime. Closed, reviewed and expired records can remain stored. The proposed cleanup below permanently removes eligible records and their reports via cascade. It has not been approved or installed.
- **No live Reddit feed.** The owner submitted the access request. Leave the importer unscheduled and disabled until approval and a review of the terms. The Reddit contact on a community offer is self-declared. No purchase or payment happens here.

## Run locally

From the source root, use Node 26, `npm ci` and `npx playwright install chromium`. Run `node verify-seats.mjs --demo` and open the loopback URL printed in the terminal. The demo uses synthetic listings, a simulated signed-in user and a disposable PostgreSQL database. External seller links are disabled. Use fictional data. Stop with Ctrl+C. Restarting creates a fresh board.

`node verify-seats.mjs` runs PostgreSQL isolation and browser checks with mocked accounts and synthetic Reddit posts. Set `SEAT_SHOTS` to an existing directory for screenshots. `--sql` runs the data and parser tests alone. Run `verify-cloud.mjs` separately because both tests build `dist-cloud-test`. Never publish that directory. An unconfigured `node build-public.mjs` preview shows an unavailable state and ships no listing data.

## Setup for a fresh environment and rollout checks

1. On a new project only, review [seats.sql](seats.sql) on a staging project with the [existing account setup](README.md). Apply it once using the Supabase SQL editor. Keep the `seats` schema outside the exposed schemas. Leave the original notebook migration alone. The board stores no private notebook data. All public data and contact handles are supplied by sellers or approved sources. A seller's Reddit handle is self-declared and unverified.
2. **Proposed retention policy only.** Obtain explicit owner approval before enabling Supabase Cron or scheduling this job. Review any reports that need preserving. The proposal checks every five minutes. It deletes closed, quarantined or past-show community offers once they are at least 24 hours old. It would also delete stale Reddit records if imports were enabled. Review any future external retention terms separately.

```sql
select cron.schedule('spare-seats-expiry','*/5 * * * *',$job$
  delete from seats.offers where
    (reddit_id is not null and (show_at<=now() or checked<=now()-interval '20 minutes' or posted<=now()-interval '96 hours'))
    or (owner_id is not null and posted<=now()-interval '24 hours' and (status<>'open' or show_at<=now()));
$job$);
```

3. On staging with two test accounts check guest reads, sign-in, creating and closing an offer, reporting and cross-owner denial. Publish a privacy notice, support contact, acceptable-use and removal process before inviting sellers. Confirm applicable resale and transfer rules. Require sellers to list transferable seats only. No checkout, proof of ownership, automatic buying or payment protection is included.
4. Assign a moderator. Two distinct signed-in reports quarantine a listing. Use the SQL editor to review flagged offers. Set a community listing's status to `removed` or clear reports and reopen it after review. A Reddit snapshot retains review status for the same active source ID. For permanent source removal, stop or filter that source in the importer too.

```sql
select o.id,o.city,o.movie,o.show_at,o.status,r.reason,r.reported
from seats.reports r join seats.offers o on o.id=r.offer
order by r.reported desc;
```

5. Use [the release steps](../README.md#public-deployment) from `feature/dining-diary` with the existing public Supabase settings. Publish only `dist` after testing. The community board needs no Reddit API credential. Guest users can read. Verified users can post up to five offers per 24 hours, close their own listings and report others. Community prices are whole rupees per seat. Sellers use a public Reddit handle so that contact happens outside the app.

## Reddit approval request · submitted

Keep this template for follow-up. Avoid duplicate requests.

Start with the [Responsible Builder Policy](https://support.reddithelp.com/hc/en-us/articles/42728983564564-Responsible-Builder-Policy) and [contact Reddit about off-platform access](https://www.reddit.com/message/compose/?to=%2Fr%2FDevvit). Describe the business model accurately and include the published privacy and removal contact. Suggested wording follows.

> We run Gentle Summer at https://gentlesummer.com. We’re requesting approval for a read-only external feature called Spare Seats. We plan to help people discover upcoming movie ticket offers in Hyderabad and Bengaluru. May we use OAuth to check approved public communities and designated ticket threads every ten minutes for posts or comments from the previous 96 hours?
>
> We propose starting with r/ticketresellingindia, r/HyderabadBuySell, r/BangaloreMarketplace and a designated r/hyderabad ticket thread. We would use rules to extract movie, venue, city, language, format, showtime, ticket count and price when available. We would show those fields with the public username, subreddit, post time and a direct link to the source. Please confirm the permitted extraction, display, attribution, retention, deletion, authentication, rate limits and any required agreement.
>
> Visitors would contact the poster on Reddit. We would not sell tickets, handle payments, send automated messages, train models or retain raw posts. The site also has a separate offers and referral blog. We plan to reconcile deleted, edited and sold listings on every refresh, hide stale results and provide reporting.

## Approved importer only

Use [Reddit's terms](https://redditinc.com/policies/data-api-terms) and [data guidelines](https://support.reddithelp.com/hc/en-us/articles/16160319875092-Reddit-Data-API-Wiki). Confirm explicit external approval for structured public display. Adapt the connector to any approved limits, OAuth flow and deletion requirements before activation. No scraping fallback.

- Schedule `node cloud/reddit-seats.mjs` on a private server every ten minutes without overlapping runs. Never run it in the browser. Use a private secret manager. Set `REDDIT_APPROVED=yes` only after approval. Supply `REDDIT_AGENT`, `REDDIT_CLIENT_ID`, `REDDIT_CLIENT_SECRET`, `GS_SUPABASE_URL` and a server-only `GS_SERVICE_KEY`. Use a dedicated secret, restrict access to the job and rotate it if exposed. The current adapter assumes application-only client credentials. Keep secrets out of logs, Git, chat and the public build.
- Set `REDDIT_SOURCES` to a comma-separated allowlist of approved community names without `r/`. For a designated thread use `community/postid`. Refresh the configured thread IDs as moderators rotate them. Check moderator rules before enabling each community.
- Each successful run atomically replaces the external snapshot. The collector checks up to ten pages of recent posts per community and the newest 100 top-level comments per configured thread. It skips ambiguous dates, missing core details and explicit sold notices. Seller replies, images, unstructured posts and unrecognised venues may be missed. It does not verify seller identity, availability or transferability. No external data is available offline.
- Monitor failures and rate limits. To stop, disable the job and run `delete from seats.offers where reddit_id is not null;` in the SQL editor. This preserves community offers. Review removal requests promptly. Test real OAuth and source reconciliation only after approval.
