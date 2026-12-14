# Pantau Jombang

Local weather addition: `/cuaca` is a full-screen map workspace combining Open-Meteo coordinate forecasts, animated LibreWXR precipitation estimates, BMKG CAP warnings, and up to three CCTV cameras within 5 km. Mobile uses a draggable Base UI bottom sheet; desktop uses floating panels consistent with `/pantau`. Forecasts, satellite/model estimates, and official warnings remain separately labeled. See `docs/cuaca-jombang.md` for sources, API contracts, actual checks, and licensing.

Latest local continuation: the `/pantau` mobile explorer now has persistent search above the map/list, a bottom filter dialog, labeled archive thumbnails, a compact five-action dock and locally hosted Plus Jakarta Sans. Camera details have compact/focus positions, a draggable handle and Perbesar/Kecilkan buttons. The existing desktop workspace remains at widths of 900px and above. CCTV attribution is plain footer text; loading, paused, unavailable and empty states have explanations and recovery actions.

Light/dark themes are available from the moon/sun button in the homepage and explorer headers. The initial theme follows the operating system; an explicit choice is stored in this browser and synchronized across tabs. The current shared dark palette uses `#07120F` background, `#0D1C17` surfaces, mint `#86C8A4`, muted surface `#14271F` and border `#294237`. Explorer dark mode filters the OSM base tiles; camera images retain their original colors. Earlier theme measurements describe the preceding palette.

The homepage uses the owner's transparent Ringin Contong PNG, continuous ornaments and the **Jombang, lebih dekat.** headline. Phone layouts retain the sticky app bar, safe-area spacing, touch controls and bottom dock. This is a responsive web interface. Open `http://127.0.0.1:3012/` with the development server running.

The previous mobile focus limit used the same maximum height as compact mode. A targeted Chrome check at 390 × 844 confirmed the correction: compact 354px, focus 574px, compact again 354px. Perbesar/Kecilkan and handle-button cycles kept the same player/media/source with zero new playback requests; the camera stayed connected. Physical touch dragging, other sizes and the new filter dialog were not browser-tested. No build, lint, typecheck or test suite was run. Changes remain local. See `DESIGN_NOTES.md` and `VERIFICATION.md` for scope and historical results.

Independent public CCTV map for Jombang. A standalone Next.js / React / TypeScript application with Leaflet, marker clustering, Tailwind, shadcn/ui (MIT) and Lucide (ISC).

## Run

```powershell
npm ci
npm run dev
```

Open http://127.0.0.1:3012. This project has its own dependencies, package lock and Git repository. It does not depend on the Pojok Aqiqah application at runtime.

## Experience

- Separate editorial homepage at `/`; explorer at `/pantau`, searchable list at `/pantau?view=list`, and browser-local favorites at `/pantau?view=list&favorites=1`. Old homepage camera/query links redirect to the explorer.
- Native-feeling mobile web layout with a curved bottom dock, safe-area spacing, accessible controls and reduced-motion support.
- Map, searchable list, category filters, a dated snapshot gallery and browser-local favorites.
- Camera selections, category, list/map mode and search are shareable through the URL. Favorites remain on the current browser.
- Kominfo v2 lists 65 locations using 63 distinct video monitors as of 14 December 2026. Location IDs keep links and favorites stable. Monitor IDs select the actual video, snapshot and health check.
- Map markers cluster; colocated cameras can be separated at high zoom. Locations imported from the official catalog remain explicitly unverified in the field.
- Camera detail popup is LIVE ONLY: connecting, paused or unavailable states never render an archive image. Includes Perbesar/Kecilkan focus mode, native fullscreen/F shortcut with focus-mode fallback, zoom/pan, live-photo download, sharing, pause and data-saving mode.
- One live image per viewer. Playback is removed when the tab is hidden, paused or the selected camera changes. Fullscreen does not create an additional player.
- 63 bundled WebP audit snapshots. They are historical documentation from **2 November 2026**, always labeled **snapshot / not live**, with capture time and source attribution. No placeholder error image is presented as a camera scene.

## Playback architecture and Vercel

The application relays public Kominfo v2 media through same-origin routes. The server keeps the public session, CSRF value and short-lived signed media URLs in memory. Each active viewer consumes server bandwidth and function time.

- `GET /api/cameras` returns the current published location list with separate location and monitor counts.
- `POST /api/playback` validates a local camera ID against the current public v2 catalog and returns local playback and fallback paths. An ID missing from the official list returns 404 with `MONITOR_MISSING`. A successful response only confirms catalog membership.
- `GET /api/live/:id?fps=5|10` obtains a signed stream from v2, validates complete JPEGs and relays frames up to the requested rate. The connection closes on cancellation, at 55 seconds or near 48 MB. The viewer reconnects while retaining the last decoded frame.
- `GET /api/stream/:id?mode=single` serves the public v2 JPEG preview for still downloads, monitoring and the labeled photo fallback. Its resolution and freshness can differ from the video.
- Session and media URL reuse are per server instance. A rejected session is discarded and refreshed. Neither a private credential nor a browser profile is needed by the server.

The source certificate for `*.jombangkab.go.id` expired on **22 October 2026**. `lib/source-tls.ts` performs hostname and CA verification and allows only that exact observed leaf fingerprint, only for CERT_HAS_EXPIRED, until **2 December 2026 UTC**. No HTTP request/token is sent before the peer check finishes. Different fingerprints, hostnames, verification errors and expiry of that grace period are rejected. Renewed CA-valid certificates work normally. There is no global TLS exception or environment flag that disables validation. Camera popups show only received live images, or an explicit connecting/paused/unavailable state; archive images remain gallery covers only.

Run `start-local.ps1` for local development. The old DiagnosticTls switch/environment override was removed. When the grace period ends, source certificate renewal (or a separately reviewed replacement trust decision) is required. Private camera credentials are not supported. Future larger-scale relaying belongs on a separate MediaMTX / WebRTC service.

## Maps and data

Leaflet is BSD-2-Clause; markercluster is MIT. Keep their notices and the visible OpenStreetMap attribution. Tiles use the standard OSM HTTPS endpoint and browser HTTP caching, without bulk downloads, offline prefetch or suppressed Referer headers. Global Referrer-Policy is `strict-origin-when-cross-origin`. The optional `NEXT_PUBLIC_MAP_TILE_URL` can select an appropriate compatible provider; its attribution must also be updated if needed. OSM's public tile service is best effort, suitable for the pilot and not an unlimited hosting SLA.

The active catalog comes from `data/kominfo-v2.json`. Run `npm run catalog:sync` to refresh the public location list from Kominfo v2 before a release. The sync validates IDs, coordinates and card membership and writes only public metadata. Review the diff for changes to shared monitors and stable links. The worker checks each monitor once per cycle. The original `data/cameras.json` and `data/audit.json` provide historical names, audit measurements and snapshot references. Removed locations remain archived.

Sources: [official v1](https://cctv.jombangkab.go.id/v1/), [official v2](https://cctv.jombangkab.go.id/v2/). Camera labels/directions and source clocks may differ. Resolution, transport success and actual scene freshness are separate facts. No claim of continuous uptime, guaranteed latency or improved original resolution is made.

## Deployment

Use the dedicated Vercel project `pantau-jombang`, Node 22, `npm ci`, and the standard Next.js build. The source repository is private; the portfolio application is public. Noindex remains enabled for this pilot. `.env*`, `.vercel/`, `.local/`, dependencies and generated build files are ignored in Git. An optional `NEXT_PUBLIC_SITE_URL` configures canonical metadata; otherwise the deployment URL is used.

Security: no arbitrary upstream URLs, no server-to-camera writes, no private camera credentials, no recording, and no private-network camera access. Browser favorites are non-sensitive local preferences. Production rollout must preserve hostname/certificate verification and the bounded source pin policy. Noindex remains enabled for the pilot.

## Admin and visitor analytics

The application now includes `/admin` with email/password login, visitor summaries and daily charts, realtime activity, observed camera connection results, and superadmin-only visitor locations and access management. The homepage has aggregate visitor statistics. Optional geolocation is rounded on the device before transmission; `/privasi` explains collection and provides revocation controls. Public camera viewing remains independent of analytics availability.

The dedicated CCTV Supabase project is `qkxiradqbkboxsvlpgsj`. MCP OAuth authentication and the database migration are complete; RLS, restricted RPC execution, aggregate statistics, retention scheduling and owner access were verified through MCP. Local credentials are configured in the ignored `.env.local`. Production is active at https://pantaujombang.web.id on the verified Vercel project `pantaujombang` in `losta-mastas-projects`. A real browser visit, Supabase persistence and WebSocket-triggered dashboard refresh were verified. See `docs/deployment-2026-11-03.md` for deployment evidence and `docs/admin-analytics.md` for access and retention details.

See `VERIFICATION.md` for actual checks and limitations. Do not interpret historical audit health as current online status.

The homepage and mobile dock use the existing shadcn/Radix foundation and original CSS motion, with no additional runtime dependencies. See `DESIGN_NOTES.md` for the inspected free/reference components and the credited landmark photograph. The owner authorized push and production publication on 3 November 2026; visitor analytics and admin access are now deployed.


The homepage hero uses the owner-provided Ringin Contong aerial video, optimized to a silent 480?856/24fps H.264 MP4 with faststart and a small WebP poster. It includes CSS perspective tilt and optional cursor/timeline seeking. Video loads on viewport visibility/idle; reduced-motion and Save-Data start with the poster. The original source video remains local and ignored; derived web assets are in `public/media/`. Lighthouse numbers from the preceding photograph-only homepage do not measure this revision.
