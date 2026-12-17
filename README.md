# Portfolio

A Nuxt 4 portfolio with a loud look: near-black (dark) or white (light), huge condensed type, a cut-out portrait over your name, code rain, and a home page made of full-screen sections you move sideways through. It has a project carousel, Pinterest-style staggered gallery and tech-stack animations, and a built-in password-protected admin. All content is edited at `/admin` and stored in SQLite plus an uploads folder, optionally kept in an S3 bucket. Built with [Nuxt UI](https://ui.nuxt.com) and Tailwind 4.

Pages: Home (horizontal sections), Work (project grid with details), Services, Contact (`mailto:` link and FAQ).

**One layout on every screen.** The home page is a row of full-screen sections that lock into place; each scrolls vertically by itself when it has more content. This is the same on phone, tablet and desktop. Moving sideways works like turning a crown: a continuous gesture (trackpad swipe or Shift + scroll) is cut into ticks, one section per tick, so one long gesture can pass several sections. On touch screens the finger scrolls the row itself and it snaps to a section. Each tick gives haptic feedback where the device allows it: a short vibration on Android, a best-effort tap on iOS Safari 17.4+, and a double pulse at the first or last section. **Mac trackpads cannot be vibrated from a web page**, so there the footer progress line thickens briefly on each tick instead. Arrow keys, the footer links and the edge buttons step one section at a time. On phones the footer is a swipeable pager (drag along the dots to step through sections, with a tick and a vibration each), nothing scrolls sideways inside a section, and a chevron shows when a section continues below. The content of each section adapts to the viewport (a single column and a git graph beside the cards on phones and upright tablets, the git tree lying on its side in landscape, and the Services list and stage on large screens). Very short windows (under 560px high) and visitors who ask for reduced motion get the same sections as an ordinary vertical page.

Every section is always in the page in reading order, with a skip link and native focus handling. Controls on touch devices are at least 44px, and the footer respects the device safe area (`viewport-fit=cover`) and keeps the active section link in view.

**Image weight.** Uploads are optimised automatically: the EXIF rotation is applied, the image is scaled to at most 2000px (never enlarged), metadata such as GPS is removed, and it is stored as WebP (GIF, AVIF and PDF are kept as uploaded; anything that cannot be decoded or would not get smaller is kept as is). `bun scripts/optimize-images.mjs` does the same kind of shrinking for oversized files in `public/`, in place and safe to re-run.

## Develop

```bash
bun install
ADMIN_USERNAME=admin ADMIN_PASSWORD='a-long-passphrase' bun run dev   # http://localhost:3000 (or http://<this-computer-IP>:3000 from your network), admin at /admin
bun test server                                                         # unit tests
```

The dev data lives in `./.data` (git-ignored). On first run the database is seeded from `server/lib/seed.ts`.

## Deploy with Docker Compose

```bash
cp deploy/.env.example deploy/.env      # then edit it
docker compose -f deploy/docker-compose.yml up -d --build
```

- Runs on Bun and listens on port 3000 **inside the container**. `docker-compose.yml` does not publish a port: attach your reverse proxy to the same Docker network, or add `ports: ["127.0.0.1:3000:3000"]` to the service.
- The named volume `portfolio-data` (mounted at `/data`) holds the database and uploaded files, so rebuilds do not lose content. **Back up** by copying that volume.
- Run it behind a reverse proxy with HTTPS (Caddy, nginx, Traefik). The admin session cookie is `Secure` by default, so the admin only works over HTTPS (set `COOKIE_SECURE=false` only for local HTTP testing).
- **Set `TRUST_PROXY=true`** and make the proxy set `X-Forwarded-For` itself (nginx: `proxy_set_header X-Forwarded-For $remote_addr;`). Login rate limiting keys on the last `X-Forwarded-For` entry; without a trusted proxy the Bun runtime cannot see client IPs, so all visitors would share one login-attempt bucket.
- **Limit request size at the proxy** (nginx: `client_max_body_size 12m;`). The app reads request bodies into memory before it can reject them.

### Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `ADMIN_USERNAME` | yes | Admin username. The app will not start without it. |
| `ADMIN_PASSWORD` | yes | Admin password, at least 12 characters. |
| `SESSION_SECRET` | recommended | 32+ chars, signs the session cookie. If unset, a random one is used per start. |
| `NUXT_PUBLIC_SITE_URL` | recommended | Public URL of the site, used for canonical links, the sitemap, `llms.txt` and JSON-LD. |
| `SEED_PROFILE_EMAIL` | first run | Email shown on the site / used for `mailto:` links on first run. Editable later in the admin. |
| `TRUST_PROXY` | yes in production | `true` when behind your reverse proxy (see above). |
| `COOKIE_SECURE` | no | `false` only for plain-HTTP testing. |
| `DATA_DIR` | no | Data directory (default `./.data`, `/data` in Docker). |
| `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, `S3_REGION` | no | All four (region defaults to `us-east-1`) turn on S3 storage: uploads are written to `uploads/` in the bucket, and the database is restored from `db/portfolio.db` at startup and uploaded again a couple of seconds after every change (and on shutdown). Local uploads from before are copied over at startup. Run one server per bucket. |

## Search engines

The server generates `/sitemap.xml` (the four public pages, dated by the last content edit), `/robots.txt`, `/llms.txt` and `/llms-full.txt`. Public pages carry a canonical link, Open Graph / Twitter cards and JSON-LD; `/admin`, `/api/` and the 404 page are `noindex`. Set `NUXT_PUBLIC_SITE_URL` to the public address so all of these use it.

To add the site to [Google Search Console](https://search.google.com/search-console):

1. Set `NUXT_PUBLIC_GA_ID` and restart the app, so the Google Analytics tag is on the home page.
2. Add a **URL prefix** property for your public address and verify it with the **Google Analytics** method, signed in with a Google account that has edit access to that Analytics property.
3. Under **Sitemaps**, submit `sitemap.xml`.
4. Use **URL inspection** on the home page and **Request indexing**.

## Installable app (PWA)

The site can be installed from the browser (Chrome and Edge show an install button, iOS Safari: Share, Add to Home Screen, and the command palette has an *Install app* action where the browser offers one). It has a web app manifest (`/manifest.webmanifest`, served from the profile so the name follows the admin), icons in `public/icons/` (regenerate with `bun scripts/make-icons.mjs CN`, using your initials) and a small service worker (`public/sw.js`): pages are fetched from the network first and the last copy is used offline, built assets and images are cached, and `/api/`, `/admin` and `/cv` are never cached. If you change `sw.js`, bump its `VERSION`. The worker only registers in production builds, and needs HTTPS (or localhost).

## Admin

- Sign in at `/admin`. Edit any section and press **Save**; the public site updates immediately.
- Sections: Profile (including phone and location, used on the CV), Counters, Experience, Stack, Services, Service plans, Projects (tags, cover and extra screenshots), Education, FAQ, Social links, CV.
- **Images**: upload from any image field (PNG, JPEG, WebP, AVIF, GIF, up to 5 MB).
- **CV**: choose between an uploaded PDF and one generated live from your details. The generated CV is ATS-friendly: a single column of plain text with the standard headings Summary, Experience, Skills, Education and Projects, and one bullet per line of each description (a long paragraph is split into sentences). Fill in Education, phone and location for a complete CV. The home-page *View CV* button opens `/cv` in a new tab either way, where the browser shows it and offers the download. Claude can read it, and fetch the file, with `get_cv`.
- Contact is a plain `mailto:` link to the profile email.
- **Experience dates** are picked with year and month selects, a *still working here* switch and a *show months* switch. The text on the site (and the CV) is generated from them, and the git tree follows them: to the month when months are shown, by whole years when hidden.
- **Projects** can list the stack items they were built with (picked from your Stack list) and carry as many extra images as you like (upload several at once). The home page **Projects** section is, on desktop and tablet, a showcase (one large picture, the previous and next showing above and below it, with the project's description, stack and link beside it; it moves on by itself, and scrolling, swiping or pressing up and down anywhere in the section changes project); on phones, a wheel with one place for each project that turns up and down. A project's pictures fade from one to the next in its place. Projects with no picture (or none that loads) are left out of both; they still have their own pages. A picture opens its project's details. Very short windows and reduced motion get a plain grid. There is no separate Work page (`/work` redirects to the section). The stack tiles, service cards, stack chips and the git tree (your avatar rides up the trunk, a coloured ball follows each branch, years light up as it passes) have similar loops that stop while you point at them (and for reduced motion).
- **Photos**: crop images when uploading them or later (the Crop button). Phones show the whole cropped picture.
- **Services**: a list of names beside a stage showing the chosen one, with its description, completed works, experience and linked projects (all set under Services). There are no separate Service plans or Services page any more (`/services` redirects to the section).
- **Scrolling words**: set the words under Profile, their speed under Appearance.
- **Splash screen**: edit the start-up log shown while the site opens (command, banner, up to 16 log lines, success message). `{name}`, `{projects}`, `{technologies}` and `{time}` are filled in.
- **Appearance** groups how the site looks and moves: your own site icon (browser tab and installed app) and a logo that replaces your name in the bottom bar (both optional); accent colours for dark and light mode; the home page's big text, typing speed, image sizes and scrolling-word speed; the projects gallery's size and speed for desktop and phones; the code rain (on or off, brightness, speed); the splash screen (on or off, speed); click bursts and the automatic highlights' speed.
- **Home page greeting**: one line across the screen on every size.
- **Home page images**: the intro shows you centred, with the greeting behind your head. Profile has an *Avatar*, a *Desktop image* for the intro (best as a transparent PNG or WebP cut-out) and a *Mobile image* for phones. An empty mobile image uses the desktop one; an empty desktop image uses the avatar. Plain photos get soft edges. On macOS 14 or later, `swift scripts/cutout.swift photo.jpg cutout.png` makes a cut-out. The head position is read from the image.
- **Home page counters**: the intro shows the first four.
- **Home page scrolling words**: Profile has a field for the words scrolling along the bottom of the intro (empty uses the job title and service names).
- **Passkeys**: once signed in with the password, open the **Security** tab and press *Add a passkey* to register a fingerprint, face unlock, device PIN or security key (give it a name to tell devices apart; remove one any time). The login page then offers *Sign in with a passkey*. The password keeps working as a fallback. A passkey only works on the host it was created on: set `NUXT_PUBLIC_SITE_URL` to your public `https://` address in production (behind a proxy it is used as the passkey origin), and register passkeys from that address, not from `localhost`. Passkeys are stored (public key only) in the same SQLite database, so they live on the data volume.

## Connect Claude (MCP)

The site has an MCP server at `/mcp`, so Claude can read, add, change and delete its content and every admin setting except Security: CV (including uploading a PDF from a public link and publishing `/resume.json`), appearance, images and website icons. For example, "add my latest project from GitHub". Cropping and uploading files from your own device stay in `/admin`. Claude reads GitHub with its own connection; the site has no GitHub access.

1. In `/admin`, open **Security** and create a key. Copy it: it is shown once.
2. Add the server to Claude:
   - **claude.ai and phone:** add a custom connector with the address `https://<your-site>/mcp`, and under *Request headers* set `Authorization` to `Bearer <key>`.
   - **Claude Code:** `claude mcp add --transport http portfolio https://<your-site>/mcp --header "Authorization: Bearer <key>"`
3. Ask for what you want. Claude is told to show each change and wait for your yes.

Changes are public as soon as they are saved, and the site cannot tell whether you approved them. The last 50 changes can be undone by asking Claude ("undo that"). Revoke a key in the admin to cut access. Keys, passkeys and the password are out of Claude's reach. Reload an open `/admin` tab after Claude has changed something, or saving it can overwrite the change.

## Analytics (PostHog)

**Analytics page.** `/admin` → **Analytics** shows visitors, CV opens, contact clicks, time on each section, what was opened and pointed at, referrers, countries and devices, and Claude can read the same numbers (`get_analytics`). It needs `POSTHOG_PERSONAL_API_KEY` (a PostHog personal API key with the `query:read` scope) and `POSTHOG_PROJECT_ID` on the server. With `NUXT_PUBLIC_SITE_URL` set, only events from that address are counted.

Optional. Set `NUXT_PUBLIC_POSTHOG_KEY` (and `NUXT_PUBLIC_POSTHOG_HOST`, `https://us.i.posthog.com` or `https://eu.i.posthog.com`) in the server's environment (`deploy/.env` with Docker) and restart; with no key nothing loads. The `NUXT_PUBLIC_*` settings can also be given as Docker build arguments (the compose file passes them), then rebuild. It runs in production builds only (never on the dev server), and is skipped on `/admin` and for browsers with Do Not Track. Events are marked `environment: production`; filter on that to hide older dev recordings. Open the site once with `?notrack` to exclude your own browser (`?track` undoes it).

- **Session replay** with all inputs masked, page views, autocapture, and PostHog's GeoIP location (country, region, city) on every event, plus the visitor's time zone and languages.
- **Events:** `cv_open` (the CV opens in a new tab; called `cv_download` before), `item_hover` (a mouse held a second on a project, stack item or service, once per visit), `contact_click` (hero button, footer, command palette), `email_click` (any mail link), `phone_click`, `outbound_click`, `project_open`, `experience_open`, `faq_skip`.
- **What people focus on:** `section_view` and `section_dwell` (seconds the section was on screen, tab visible). In PostHog, build an Insight of `section_dwell` summed by `section`, a funnel `section_view` to `contact_click`, and a trend of `project_open` by `project`.

The location is the IP lookup, which is city-level. Exact positions would need the browser's location prompt, which this site does not ask for.
