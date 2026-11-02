# Verification — map portfolio, 2 November 2026

The source audit and previous player-only prototype are separate observations. This document describes the map version; historical source health is not current live availability.

## Completed before the first deployment

- Independent `npm install --prefer-online` completed; `node_modules` is a normal directory, no longer a junction. Package versions are pinned and `package-lock.json` is committed. Two initial stale-cache/version-resolution failures were resolved before installation completed.
- Local Next.js page and catalog endpoint returned HTTP 200.
- Runtime catalog: 76 unique camera IDs; 61 unambiguous source positions, 2 conflicts (98 and 100), 13 missing positions, 63 historical scene snapshots. Conflict/missing positions are null and remain in the list.
- TypeScript `tsc --noEmit` completed without diagnostics after dependency isolation and the new API/map implementation.
- The browser uses the existing Chrome session through DevTools/Playwright CDP, without CUA or another profile. An off-screen, zero-viewport Chrome window initially prevented correct map rendering/screenshots. Restoring the existing window/viewport allowed rendering: 24 loaded tiles and 9 visible marker/cluster elements in the desktop sample. Clusters are not counted as individual cameras.
- Desktop screenshot inspected at 1440×1000. No uncaught page errors were observed in that check.
- Live playback in standard TLS mode returned 503 for the expired source certificate, as expected; no global TLS exception is configured for production.
- Public-source scan found no hardcoded JWT in application/data/helper source. Local temporary links, diagnostic state and deployment metadata remain ignored.

## Pending / limits

The targeted interaction pass and Vercel build/deployment results are recorded below when completed. No full lint/unit/E2E suite or sustained stream/traffic/load benchmark has been run. Device-size emulation does not prove physical iOS/Android behavior. A historical camera image or successful transport does not establish a fresh scene or continuous uptime.
