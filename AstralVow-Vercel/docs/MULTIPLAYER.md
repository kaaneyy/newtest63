# Astral Vow multiplayer operations guide

**Status — opt-in infrastructure for private testing.** Merging this change does not provision servers, enable multiplayer on Vercel or start billing. Use the existing static build for solo play. Run a separate staging hostname when ready. Everything the player needs runs in a browser.

## What players get

| Mode | Rules and storage |
| --- | --- |
| Story | Menu → Story opens four Lantern Row battles. Solo practice, Castle, collection, levels, currency, training, achievements and story live in the active save. No entry cost for chapters. |
| Online League | Two signed-in accounts, three fighters each, first pick is captain. Both sides use the same Tactical auto-battle logic. No computer opponent substitutes. |
| Online Cup | Eight distinct accounts. Seven rounds with four simultaneous battles each. Everyone meets everyone once. The same trio stays locked for all seven rounds at level 1 with zero mastery. Wins determine placement, then cumulative surviving HP margin, then the server's initial random seat order. First place earns a crown. Cups do not modify League LP. |
| Solo practice | The original local League, Cup draft and duels remain available separately. They cannot award online points. |

The online game is a lineup-based auto-battler. Players choose teams before the match. Workers run the browser's combat engine on the server at 60 simulated steps per second. The browser interpolates half-second snapshots against a shared round clock. Field orders are automated. There is no live manual casting or mid-Cup shopping in this version. Replays are generated before playback and can reveal the outcome early to someone inspecting the response. The server alone settles results. Keep this in mind before adding spectators, wagers or live input.

### Fairness and progression

- The server reads the existing League divisions, LP win/loss rules, 100 LP promotions, gates and 99 LP cap from the shipped League code. It applies Tactical rewards once per match. Marks, shards and crowns are separate server counters. They do not purchase solo upgrades.
- Each account can select any three different fighters. Ranked level starts at 1 and increases once per four completed League matches up to 40. Mastery increases at levels 6, 12, 18, 24 and 30. All three fighters inherit those values. This progression is a starting design for playtesting. The server ignores browser levels, purchases, saves, cosmetics, boosts and claimed results.
- Matchmaking uses the account's division index × 100 + LP and the **actual selected team's** HP, attack, level, mastery and trait bonuses. An account holds at most one queue or contest seat. Both limits below must pass for both players and for the entire Cup field. The newest ticket controls the allowed window. League favors the longest-waiting eligible account and its nearest compatible opponent.

| Time each player has waited | Maximum LP gap | Maximum power gap relative to the weaker team |
| --- | ---: | ---: |
| Under 30 seconds | 50 | 10% |
| 30–59 seconds | 75 | 15% |
| At least 60 seconds | 100 | 20% |

A small population can mean a long wait, especially in high-rank Cups. No forced mismatches. Keep the queue panel open. Tickets expire after 45 seconds without polling. After matching, the game runs even if a player disconnects. Reopen the online panel to resume. **Done** releases your seat. Finished contests and replays expire after 24 hours. Account totals remain.

### Private saves and offline access

1. Sign in on the enabled host. Open **Menu → Cloud save**. Choose **Use this story** to upload the current local save or **Use cloud story** to restore. Check the name and wins before confirming a replacement. Guest saves remain separate.
2. Linking enables autosave in that tab. Wait for sync before switching devices. Every write includes the linked account and the last accepted revision. A conflict pauses sync. Review both copies and select which one to keep. There is no automatic merge. Use one active tab per account.
3. To play offline, first load the enabled site over HTTPS or loopback and allow the service worker to install. After installation, reopen the same site in that browser. The cache includes the shell, fonts, portraits and story art. Audio and optional animated visits require network or existing browser cache. The worker never caches API responses. Sync requires a connection. Offline device storage can be cleared by the browser. Sign out on shared devices.
4. Browser storage belongs to one origin. A new hostname cannot import an old Vercel save automatically. For existing saves, plan a same-origin cutover or a separately reviewed export/import flow before moving users. A private cloud story is user-editable and never proves ranked ownership.

## Local setup with no purchase

Use Node 24 and npm. From the repository root on macOS or Linux run

```sh
cd AstralVow-Vercel
node --test tests/*.test.cjs
cd server
npm ci
npm test
MULTIPLAYER_ENABLED=true LOCAL_DEV=true npm start
```

Open **http://127.0.0.1:8080** exactly, using 127.0.0.1 rather than localhost for same-origin checks. Development binds only to loopback and stores a private PGlite database in `server/.local-pg/`. Stop with Ctrl+C. Never commit that folder or point a public deployment at it.

Use separate browser profiles for two different users. Tabs in one profile share cookies. Register two accounts, select identical trios, then queue for League. Both viewers should see the same battle from their own sides and complementary results. For the Cup, use eight separate accounts close in rank and power. Verify that seven waiting players cannot start. Test reload, a lost connection and **Done**. Private staging currently has open registration. Use a provider firewall or private access gateway to restrict access to testers.

## Buying a server later

Start with a private staging environment in the region nearest the players. **1,000 players and 100 simultaneous fights are sizing targets, not a published capacity guarantee.** A League fight involves two viewers. A full Cup uses four battles per round.

1. Choose a provider with SSH keys, snapshots and a firewall. For example, use [DigitalOcean Droplets](https://docs.digitalocean.com/products/droplets/how-to/create/) or [Hetzner Cloud](https://docs.hetzner.com/cloud/servers/getting-started/creating-a-server/). Create a project, enable account MFA, add billing and a budget alert. Review the live monthly estimate, storage, bandwidth, backup and IPv4 charges before buying.
2. Choose Ubuntu 24.04 LTS, x86-64, **4 dedicated vCPUs, 8 GB RAM and 80–160 GB SSD** as a first staging machine. The example runs the API, two worker threads, PostgreSQL 17 and Caddy together. This single machine has no failover. Prefer a managed PostgreSQL service with point-in-time recovery for public launch. Scale to 8 vCPUs and 16 GB if tests or database load justify it.
3. Upload your SSH public key, never your private key. Create the machine and record its public IP. Allow TCP 22 only from your administrator IP. For public HTTPS certificates allow ports 80 and 443 to Caddy. Keep ports 5432 and 8080 private. During private tests restrict access through your firewall or gateway after certificate validation. Account for IPv6 too.
4. In your DNS provider add an A record such as `stage.example.com` pointing to the server. Add AAAA only if IPv6 is configured. Keep the existing game domain unchanged. Wait for DNS to resolve.
5. Sign in by SSH, install system security updates, Git and [Docker Engine with the Compose plugin](https://docs.docker.com/engine/install/ubuntu/). Use an administrator account authorized to run Docker. Enable automatic security updates. Configure provider backups and keep a separate encrypted database backup off the machine.

## Staging deployment when authorized

The following commands are for a future host. They assume a fresh database and an already reviewed branch or release tag. The Compose stack serves browser assets and the API from one HTTPS origin. Caddy handles certificates. The existing Vercel static output alone cannot run the persistent scheduler.

```sh
git clone https://github.com/kaaneyy/newtest63.git
cd newtest63
git checkout --detach YOUR_REVIEWED_COMMIT
cd AstralVow-Vercel/server
umask 077
cp .env.example .env
openssl rand -hex 32
openssl rand -hex 32
```

Replace the checkout placeholder with a real Git reference. For a private repository use a read-only deploy key. Edit `.env` in a secure editor. Set `GAME_DOMAIN` to the hostname only. Put different generated hex strings in `DB_ADMIN_PASSWORD` and `DB_APP_PASSWORD`. Save them in a password manager. Set `WORKERS=2`. Keep secrets outside Git. Set `MULTIPLAYER_ENABLED=true` **only on the approved staging host**.

```sh
docker compose config --quiet
docker compose build game
docker compose up -d
docker compose ps
docker compose logs --tail 100 game
curl --fail https://stage.example.com/healthz
```

Replace the example hostname. Health should return `ok`. Check the League, Cup, offline and account isolation steps above before inviting anyone. The database initialization scripts run only on an empty volume. Changing an environment variable later does not change existing PostgreSQL passwords. Use an explicit role rotation or migration. To stop the stack without deleting saves use `docker compose stop`. Keep the database volume.

### Production database option

Provision PostgreSQL 17 in the same region with private networking and automated backups. Have the database administrator apply `server/schema.sql` and grant a separate app role schema usage and SELECT, INSERT, UPDATE and DELETE on the game tables. Use the provider's verified TLS connection with its CA certificate. Do not disable certificate verification. Replace the Compose game DATABASE_URL with the secret connection string, remove its local db dependency and omit the db service. Keep `TRUST_PROXY=true` only behind a trusted proxy that overwrites X-Real-IP. Use synchronized clocks on all hosts.

## Backups, releases and rollback

- The single-host option keeps PostgreSQL in a named volume. Run an encrypted off-host backup at least daily and before updates. A snapshot alone does not verify that restoration works. For the bundled database, from the server folder run
  ```sh
  umask 077
  docker compose exec -T db pg_dump -U postgres -d astral -Fc > "astral-$(date -u +%Y%m%dT%H%M%SZ).dump"
  ```
  Move dumps to protected storage outside the repo. Test with `pg_restore --no-owner --no-acl` into a separate blank database. Reapply grants, invalidate restored sessions and verify player totals and story revisions before routing traffic. Document recovery time and maximum acceptable data loss.
- Before changing releases, close queues to testers, wait for active matches to finish, verify the backup, record the current commit and keep its image. Apply reviewed, backwards-compatible schema migrations first. Build the next version, run tests, restart the game and check health and sign-in. Close old game tabs for a new service worker to activate. Roll back to the previous image or commit if necessary. Restore data only through a separately tested recovery plan.
- Match creation and settlement use database transactions. Workers reserve a round for 60 seconds. A failed worker can be retried with the same seed. Restarting does not require a browser to send a winner. Keep the same rules across workers during updates.

## Capacity tests and scaling

From `AstralVow-Vercel/server` after `npm ci`, run these checks before each release.

| Command | What it measures |
| --- | --- |
| `npm test` | Accounts, private save conflicts, queue rules, seven Cup rounds, crash recovery, LP settlement, offline cache and combat |
| `npm run bench -- 100 2` | 100 seeded simulation jobs on two worker threads, including startup and replay serialization |
| `node load-local.cjs` | A disposable in-memory PGlite database and loopback HTTP. Creates 1,000 synthetic users, queues 200, prepares 100 concurrent contests, reads 200 replays and 800 profiles, then asserts exactly 100 wins across 200 settlements |

One local diagnostic using the same workload with a disposable PostgreSQL 17 container took about 1.84 seconds for enqueue and matching, 2.61 seconds to prepare 100 games, 2.02 seconds for 1,000 reads and 0.49 seconds to settle. The 95th percentile read took 207 ms with 48 request slots. These are individual test runs. They use pre-created sessions, accelerated timers and a local network. They do not include 1,000 simultaneous logins, prolonged browser polling, TLS, asset downloads, mobile connections or a sustained write workload.

Before opening to the public, run an authorized, private staging test with real PostgreSQL and TLS. Ramp to 1,000 connected clients with 100 overlapping boards, keep polling for at least 30 minutes, include both modes and cloud saves, then restart a worker and disconnect selected clients. Verify standings, account isolation, queue expiry and identical rank balances after retries. Track the following.

- An active match page polls every two seconds. At 1,000 actively polling pages, budget for roughly 500 reads/second plus writes. The browser reuses the replay between polls. Inspect p95 latency, errors, database connection wait, query latency, worker CPU, memory, round start delay and expired leases. As an initial staging target, investigate reads above 500 ms p95, errors above 1%, or a growing preparation backlog.
- Separate match search wait caused by scarce eligible opponents from server processing time. Monitor queue depth by mode, oldest ticket and LP/power gaps. Do not hide overload by relaxing fairness.
- If CPU is the limit, increase worker threads gradually while reserving cores for HTTP and PostgreSQL. Then add game instances behind a load balancer using the same PostgreSQL database. Transaction locks and leases coordinate work. Budget up to 12 database connections per process plus administration. Keep all hosts time-synchronized. Use a shared rate limiter and centralized metrics before adding replicas.
- For database pressure, move to managed PostgreSQL with private networking, automatic backups and point-in-time recovery. Check query plans and connection pooling. Replays expire after 24 hours. For higher volume, archive completed replays in private object storage with short retention. Never cache API responses at a CDN. Public assets may be served through a CDN with coordinated service worker versioning.
- Before a public launch, add account recovery and verification, abuse controls against alternate-account farming, account deletion, a privacy and retention policy, alerting and a tested restore procedure. Passwords use salted scrypt and session cookies are HttpOnly, SameSite=Strict and Secure on HTTPS. The starter login limit and two concurrent password hashes per process are intentionally conservative. Test burst logins separately. The example assumes a single trusted Caddy hop.
