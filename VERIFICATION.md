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

## Focused fixes and regression checks, 2 November 2026

- Fixed local playback origin validation to compare the incoming origin with the request Host, avoiding the internal Next.js routing hostname. Browser requests now reach upstream validation (503 / SOURCE_UNAVAILABLE for the expired source certificate); unknown IDs return 404 and invalid JSON input returns 400. A separate request with an unrelated Origin returns 403.
- Removed the detail panel's global Escape listener so leaving fullscreen cannot also dismiss the selected camera. The focused check entered native fullscreen, exited through the Fullscreen API, then sent Escape and confirmed the detail remained open. Native browser handling of the physical Escape key was not re-proven in this automated pass.
- Forced the fullscreen dialog fallback at 320 x 844: the dialog occupies the viewport, scrollWidth and clientWidth are both 320, and Escape closes the dialog while retaining the camera detail.
- Selected markers are revealed from clusters and repositioned clear of the detail panel. The measured selected marker ended at x=843..879 while the detail panel started at x=957 in the desktop check.
- Darkened secondary copy. Computed contrast for five affected text samples (intro, source failure explanation, snapshot date, coordinate note and source attribution) was 5.27:1 to 5.40:1 against their opaque backgrounds. This is a targeted contrast check, not a full accessibility audit.
- Six focused browser checks completed using Playwright CDP with the existing Chrome profile. No uncaught page errors occurred during that pass. One earlier fullscreen attempt fell back instead of entering native fullscreen, so its native-only wait timed out; the subsequent pass handled both modes and entered native fullscreen successfully. Temporary scripts and detailed output remain in ignored `.local/`.

## Deployment and remaining limits

- Vercel deployment `dpl_FgdSxj5zTHYmKgEZfsVbFhD65VLU` (commit `139126d`) reached READY. The later origin-fix deployment `dpl_5XuVoRt4az8RAeTvz8zwjPUD3W6x` (commit `f8e4f84`) is BLOCKED before build, with no build events. The Vercel API reports: "The deployment was blocked because the commit author doesn’t have permission to create deployments for this project." The linked error points to project collaboration / team configuration. The connected Vercel account uses a different primary email from the Git commit author; account/Git author linkage requires resolution by the owner. Commit authorship and deployment access were not altered to bypass this restriction. The latest fixes must not be described as deployed.
- Live remains unavailable in standard TLS mode because of the source certificate. Production TLS verification remains enabled; historical snapshots stay explicitly labeled as not live.
- No new full lint/typecheck/unit/E2E suite, standalone build, sustained stream benchmark, or load test was run for these focused fixes, following the owner's instruction to test only reported errors. Device-size emulation does not prove physical iOS/Android behavior. A historical camera image or successful transport does not establish a fresh scene or continuous uptime.
