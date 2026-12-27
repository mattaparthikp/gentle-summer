# Spare Seats · pilot setup

This feature branch has no live Reddit feed or production database changes. The community board can launch independently. Use `#/seats/hyderabad` or `#/seats/bengaluru` from the app root. Experiences → Spare Seats opens the last city selected on this device. Share links append the offer UUID.

## Run locally

From the source root, use Node 26, `npm ci` and `npx playwright install chromium`. Run `node verify-seats.mjs --demo` and open the loopback URL printed in the terminal. The demo uses synthetic listings, a simulated signed-in user and a disposable PostgreSQL database. External seller links are disabled. Use fictional data. Stop with Ctrl+C. Restarting creates a fresh board.

`node verify-seats.mjs` runs PostgreSQL isolation and browser checks with mocked accounts and synthetic Reddit posts. Set `SEAT_SHOTS` to an existing directory for screenshots. `--sql` runs the data and parser tests alone. Run `verify-cloud.mjs` separately because both tests build `dist-cloud-test`. Never publish that directory. An unconfigured `node build-public.mjs` preview shows an unavailable state and ships no listing data.

## Community activation

1. Review [seats.sql](seats.sql) on a staging project with the [existing account setup](README.md). Apply it once using the Supabase SQL editor. Keep the `seats` schema outside the exposed schemas. Leave the original notebook migration alone. The board stores no private notebook data. All public data and contact handles are supplied by sellers or approved sources. A seller's Reddit handle is self-declared and unverified.
2. Enable Supabase Cron. Schedule the following database housekeeping job once, independently of the importer. It handles stale records even during an outage. The browse query excludes started shows immediately. Community records stay for at least 24 hours for posting limits. Adjust the schedule and retention to the approved terms before enabling any external source.

```sql
select cron.schedule('spare-seats-expiry','*/5 * * * *',$job$
  delete from seats.offers where
    (reddit_id is not null and (show_at<=now() or checked<=now()-interval '20 minutes' or posted<=now()-interval '96 hours'))
    or (owner_id is not null and posted<=now()-interval '24 hours' and (status<>'open' or show_at<=now()));
$job$);
```

3. With two test accounts check guest reads, sign-in, creating and closing an offer, reporting and cross-owner denial. Publish a privacy notice, support contact, acceptable-use and removal process before inviting sellers. Confirm applicable resale and transfer rules. Require sellers to list transferable seats only. No checkout, proof of ownership, automatic buying or payment protection is included.
4. Assign a moderator. Two distinct signed-in reports quarantine a listing. Use the SQL editor to review flagged offers. Set a community listing's status to `removed` or clear reports and reopen it after review. A Reddit snapshot retains review status for the same active source ID. For permanent source removal, stop or filter that source in the importer too.

```sql
select o.id,o.city,o.movie,o.show_at,o.status,r.reason,r.reported
from seats.reports r join seats.offers o on o.id=r.offer
order by r.reported desc;
```

5. Build from the reviewed feature branch with the existing public Supabase settings. Use the [release steps](../README.md#public-deployment) with this branch substituted for the older source. Publish only `dist` after testing. The community board needs no Reddit API credential. Guest users can read. Verified users can post up to five offers per 24 hours, close their own listings and report others. Community prices are whole rupees per seat. Sellers use a public Reddit handle so that contact happens outside the app.

## Reddit approval request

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
