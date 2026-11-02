# Pantau Jombang

Independent public CCTV map for Jombang. A standalone Next.js / React / TypeScript application with Leaflet, marker clustering, Tailwind, shadcn/ui (MIT) and Lucide (ISC).

## Run

```powershell
npm ci
npm run dev
```

Open http://127.0.0.1:3012. This project has its own dependencies, package lock and Git repository. It does not depend on the Pojok Aqiqah application at runtime.

## Experience

- Map, searchable list, category filters, a dated snapshot gallery and browser-local favorites.
- Camera selections, category, list/map mode and search are shareable through the URL. Favorites remain on the current browser.
- 76 unique cameras: 61 have one source coordinate, 2 have conflicting coordinates and 13 have none. Conflicting/missing positions remain selectable in the list without an invented marker.
- Map markers cluster; colocated cameras can be separated at high zoom. Locations imported from the official catalog remain explicitly unverified in the field.
- Camera detail panel: original aspect ratio, fullscreen and F shortcut, fullscreen dialog fallback, zoom/pan, image download, pause and data-saving mode.
- One live image per viewer. Playback is removed when the tab is hidden, paused or the selected camera changes. Fullscreen does not create an additional player.
- 63 bundled WebP audit snapshots. They are historical documentation from **2 November 2026**, always labeled **snapshot / not live**, with capture time and source attribution. No placeholder error image is presented as a camera scene.

## Playback architecture and Vercel

Vercel hosts the UI, catalog and short API operations. Live MJPEG is loaded directly by the browser from the official public source when available; Vercel is not used as a permanent video relay.

- `GET /api/cameras`: catalog, coordinate confidence, audit metadata and counts; no access tokens.
- `POST /api/playback`: validates an allowlisted numeric camera ID, obtains the official public frontend session, checks a bounded JPEG snapshot, and returns an HTTPS MJPEG descriptor (`kind`, `src`, `expiresAt`, `checkedAt`). Only the public read-only token may appear in a browser image URL. Private camera/RTSP credentials are never supported by this endpoint.
- `GET /api/stream/:id?mode=single`: bounded JPEG download; known placeholder error frames are rejected. Continuous requests to the old proxy return 410.
- Short Node functions use a 20-second deployment limit, bounded reads and cancellation. Token caching is best effort per instance; it is not a distributed video relay or durable state.

At audit, the source certificate for `*.jombangkab.go.id` expired on **22 October 2026**. Standard development and production verify TLS. When validation or source playback fails, the map/gallery stay usable and the camera shows its dated audit snapshot (or a clear no-snapshot state), without claiming to be live.

`start-local.ps1 -DiagnosticTls` exists only for local diagnosis. It is refused outside development; never configure its environment flag on Vercel. Do not publish private camera credentials. Future RTSP integration belongs behind a separate MediaMTX / WebRTC service; the frontend can remain on Vercel.

## Maps and data

Leaflet is BSD-2-Clause; markercluster is MIT. Keep their notices and the visible OpenStreetMap attribution. Tiles use the standard OSM HTTPS endpoint and browser HTTP caching, without bulk downloads, offline prefetch or suppressed Referer headers. Global Referrer-Policy is `strict-origin-when-cross-origin`. The optional `NEXT_PUBLIC_MAP_TILE_URL` can select an appropriate compatible provider; its attribution must also be updated if needed. OSM's public tile service is best effort, suitable for the pilot and not an unlimited hosting SLA.

`data/cameras.json` is the curated, token-free runtime catalog. `data/audit.json` retains the original measured evidence. `scripts/prepare-audit.py` can reproduce imports from the earlier local audit frames using Pillow; it is a maintainer helper, not a deployment dependency. It rejects ambiguous positions instead of guessing them.

Sources: [official v1](https://cctv.jombangkab.go.id/v1/), [official v2](https://cctv.jombangkab.go.id/v2/). Camera labels/directions and source clocks may differ. Resolution, transport success and actual scene freshness are separate facts. No claim of continuous uptime, guaranteed latency or improved original resolution is made.

## Deployment

Use the dedicated Vercel project `pantau-jombang`, Node 22, `npm ci`, and the standard Next.js build. The source repository is private; the portfolio application is public. Noindex remains enabled for this pilot. `.env*`, `.vercel/`, `.local/`, dependencies and generated build files are ignored in Git. An optional `NEXT_PUBLIC_SITE_URL` configures canonical metadata; otherwise the deployment URL is used.

Security: no arbitrary upstream URLs, no server-to-camera writes, no privileged credentials, no database or login, no recording, and no private-network camera access. Browser favorites are non-sensitive local preferences. Production rollout must keep TLS verification enabled.

See `VERIFICATION.md` for actual checks and limitations. Do not interpret historical audit health as current online status.
