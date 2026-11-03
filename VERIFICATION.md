# Verification — map portfolio, 2 November 2026

The source audit and previous player-only prototype are separate observations. This document describes the map version; historical source health is not current live availability.

## Active mobile explorer: focused height correction

- Source inspection found the preceding mobile CSS gave focus the same height limit as compact mode. The new panel has compact content height capped at 60% and focus height equal to the available map/list area minus 16px, with an independently scrollable body. Search, filter dialog, thumbnail rows, dock, local font and viewport/safe-area handling were implemented as described in `DESIGN_NOTES.md`.
- Used the existing Chrome DevTools connection and existing local camera-96 tab, with one 390 × 844 mobile/touch viewport emulation, to check that specific sizing defect and player continuity. No new browser/profile was launched and no CUA was used. The first immediate measurement occurred during a development refresh and had no mounted panel; the subsequent targeted observation found the same URL/selection and a connected media element before checking the interaction.
- The check returned: compact 354px, focus 574px, compact again 354px; `focusLarger: true`, `sameOnFocus: true`, `sameOnCompact: true`, `samePlayer: true`, `sameSource: true`, `newPlaybackRequests: 0`, `gripExpands: true`, final presentation compact, phase connected and horizontal overflow false. It exercised Perbesar/Kecilkan and click activation of the grip. The temporary fetch observer was restored in a finally block.
- The 390px sample also resolved the mobile font-family to the local Next font, and the inspected page had no Next error overlay. These are narrow observations, not a complete console, accessibility, layout or performance audit.
- Pointer-drag behavior was reviewed in source; actual touch dragging was not exercised. The new filter dialog, native keyboard/virtual-keyboard behavior, physical devices, theme matrix, remaining viewport sizes, native fullscreen, share/download and sustained playback were not newly checked. No screenshot, build, lint, typecheck or automated test suite was run. Earlier Lighthouse values do not measure this revision.
- No commit, push or deployment was performed. Current work is local.

## Current continuation: desktop explorer and player identity

- Saved source implements the revised desktop workspace, footer-only plain-text CCTV attribution in the explorer, explicit loading/paused/unavailable/empty states and the deeper shared dark palette. Details are in `DESIGN_NOTES.md`. Historical color measurements and Lighthouse results below predate this revision.
- The preceding session's targeted Chrome evaluation reported `checked: true`, `sameMediaOnFocus: true`, `sameMediaOnCompact: true`, `sameSourceOnFocus: true` and `newPlaybackRequests: 0`. Its accompanying observation reported that the camera remained connected. This covers the observed Perbesar/Kecilkan cycle only; the pasted result is truncated after the compact dimensions, so no complete viewport result is recorded.
- Source review in this continuation confirms one `CameraPlayer` keyed by camera ID, a stable media ref callback and presentation-independent playback-effect dependencies. Presentation changes use the same component tree; native fullscreen targets the same player root. This source observation is separate from the inherited browser result.
- Small edits after the previous browser check added fullscreen naming, corrected the share-input ref and scrolled the selected sidebar row into view. Those edits have not received a subsequent browser check. Native fullscreen, sharing, keyboard behavior, every responsive size and sustained playback were not newly exercised.
- Inspected the installed Motion and Radix package notices and copied their MIT licenses into `licenses/`; updated README, design notes and third-party notices. No browser check, build, lint, typecheck, automated test suite or screenshot was run during this continuation, following the owner's testing preference. No commit, push or deployment was performed.

## Latest local homepage: Ijo Abang typography and phone layout

- Source implements a two-color `Jombang, lebih dekat.` headline, coordinated section headings, green/red signature, and a red closing CTA with correct light/dark text tokens. No new font or runtime dependency was added. Existing animation code remains unchanged.
- Phone CSS includes a sticky safe-area-aware app bar, 44px theme control, 52px hero/category touch controls, 16px search input, two-column categories, a smaller illustration composition and bottom-dock spacing. The duplicate header CTA is omitted on phones while hero/dock retain map access. These are source properties, not measured device results.
- A focused Chrome check was attempted for mobile acceptance. The first evaluation timed out after 60 seconds waiting for the browser connection. The sequence was stopped instead of repeatedly opening browser sessions; no CUA or alternate browser profile was used. No new successful width, screenshot, interaction or physical-device check is claimed. Earlier browser results apply to earlier revisions.
- No build, lint, typecheck, full suite, commit, push or deployment was performed. Current work remains local.

## Shared light/dark mode

- Implemented root palette tokens, early theme initialization, an accessible shadcn toggle, system preference fallback, localStorage persistence and cross-tab synchronization. Shared styling covers homepage, explorer modes, dialogs, camera details/player UI, mobile dock and 404. Existing camera/map imagery is not recolored. No new dependency.
- The development server temporarily returned 500 while the root imported the theme stylesheet before that new file existed. After file creation it returned HTTP 200. Focused browser checks were used to verify recovery and theme behavior, not a routine full test pass.
- On the connected existing Chrome homepage, dark body/home backgrounds computed to RGB(17,27,25). Switching to light gave RGB(248,245,239). Light primary background/text computed to RGB(20,95,76)/RGB(255,255,255); dark primary background/text computed to RGB(142,201,169)/RGB(6,37,31), matching the supplied palette.
- Dark homepage search/steps/ornament panels computed to RGB(28,44,40); featured camera/about backgrounds computed to RGB(37,57,50). Navigation to `/pantau?view=list` preserved the saved dark choice; header, sidebar, camera card and information dialog used RGB(28,44,40), with heading/dialog text RGB(240,247,242). Switching both directions in that route worked. No Next error overlay was present; console error/warn list after this navigation and dialog check was empty.
- No build, typecheck, lint, full suite, screenshot, new responsive/contrast audit, playback probe or performance benchmark was run. Source covers map/favorites/detail/404; these were not individually browser-tested in this change. Theme initialization timing was reviewed in source, not filmstrip-measured. Changes remain local; no commit, push or deployment.

## Active homepage: transparent PNG and continuous ornaments

### Reported stationary motion: focused diagnosis and fix

Chrome DevTools on the existing homepage confirmed `prefers-reduced-motion: reduce` true. Before the fix, the tower, orbit, star and note animations were running but all computed transforms were `none`; only opacity changed. The reduced-motion implementation caused the reported stationary appearance.

The owner's explicit request for visible movement is now implemented with smaller/slower transform animations in the reduced variant. A focused check in that same browser sampled the tower, both orbits, both stars and both side notes at seven points over 12.06 seconds. Each had seven distinct transform matrices, continuously advancing animation time, `running` state, infinite iterations and `0s` delay. The interval exceeds the tower's 10-second cycle. No browser/OS preference was changed. No FPS, screenshot, full suite, build or device benchmark was run. Earlier no-browser statements below describe the initial implementation before this reported-error check.

- Replaced the active scroll-story hero with a server-rendered landmark composition using the owner's PNG. Header inspection reports 1086 × 1448, PNG color type 6 (RGBA), 1,305,733 bytes. Original copied unchanged to `public/artwork/ringin-contong.png`.
- Source review: infinite CSS loops have no initial delay, hover pause, scroll threshold, localStorage dependency or play/pause control. Transform/opacity are the only animated properties. Reduced motion has a gentler continuous opacity variant that takes precedence over the global animation reset.
- Source review: image uses contain, intrinsic dimensions, responsive sizes and preload; mobile stacks the content; actions stay in normal flow; camera archive labels remain; search/category query parameters are retained; usage cards link to the existing map, list and favorites routes.
- No browser interaction/animation check, screenshot, build, typecheck, lint, test suite or Lighthouse audit was run for this revision. Smoothness, overflow and physical-device behavior remain unmeasured. No new runtime error was reported or diagnosed. No commit, push or deployment was performed.
- Previous scroll-story, video and visual/performance results below are historical and do not validate this active hero.

## Latest continuation: owner's Heritage Premium palette

- Implemented locally in `app/page.tsx`, `app/home.css` and the scroll geometry calculation in `components/home-scroll-story.tsx`. README and design notes describe the scope. Existing uncommitted work was retained.
- Source review matched the search form's `q` / `view` fields and category links to the existing query reader in `components/viewer.tsx`. This is not a runtime form-submission result.
- Source review covered homepage-scoped color tokens, green primary buttons, charcoal text on gold, responsive CSS, visible focus, safe-area spacing, documentary image labels and missing-cover handling. The short-screen flow uses a nonzero scroll range rather than the sticky-only calculation. These observations are implementation review, not measured layout, contrast, accessibility or video behavior.
- No browser, screenshot, build, typecheck, lint, test suite, Lighthouse or live-source probe was run for this continuation, following the owner's instruction to test only when errors are found or reported. No application runtime error was diagnosed in this continuation. Earlier measurements do not apply to the new homepage.
- No commit, Git push or deployment was performed. Responsive behavior, search submission, scroll motion and media playback in this revision remain unverified in the browser.


## Latest local revision: homepage, mobile dock and live-only popup

This section supersedes the earlier TLS-blocked snapshot fallback behavior below. Changes in this revision are local; no Git push or Vercel deployment was performed.

- `/` is now a separate statically prerendered editorial homepage. `/pantau` is the explorer. Query links shared before this change redirect to `/pantau` with their parameters preserved. Favorites now have a URL filter (`favorites=1`), while the actual saved IDs remain browser-local.
- Mobile uses a curved five-action bottom dock, safe-area spacing and a scrollable camera detail sheet. Home and list width checks at 320, 390, 768 and 1440 pixels found no horizontal page overflow. This is browser emulation, not a physical-device certification.
- The camera popup renders LIVE ONLY. Focused checks verified a changing MJPEG source, connection renewal, pause clearing the image, and an unavailable camera displaying status without archive images. Historical snapshots remain labeled gallery/homepage covers.
- Direct MJPEG has a same-origin `/api/live/:monitor` compatibility path. A focused read received HTTP 200, `multipart/x-mixed-replace`, and two JPEGs with different SHA-256 hashes. Each response has a 17-second total deadline, 48 MB cap and first-frame validation; the viewer renews after 13 seconds. A final live-JPEG polling mode is explicitly labeled and runs only if both MJPEG paths fail.
- All 76 camera IDs were probed using two bounded current-image requests each, two workers maximum. 62 returned two changing scene frames in that pass. Sengon Selatan (162) had one transient failure and subsequently returned two valid, differently hashed frames on a focused retry, bringing confirmed changing sources to 63. The 13 Alun-alun cameras (120?132) did not yield a usable scene: requests failed/timed out or returned the same 5,427-byte black JPEG. A retrieved example was visually inspected and its hash added to placeholder rejection. These observations are dated samples, not an uptime guarantee or a claim all 76 source cameras work.
- Source TLS was checked through Node and Windows Schannel. The hostname matches; the leaf expired 22 October 2026. The narrowly scoped pinned-certificate grace policy accepts only the observed fingerprint with CERT_HAS_EXPIRED until 2 December 2026 UTC. Six focused policy checks covered correct pin, wrong pin, wrong hostname, another certificate error, grace expiry and a renewed CA-valid certificate. No global TLS verification override remains.
- A production build initially exposed a TypeScript mismatch in the TLS connection options. The connection now passes only the fixed source host/port/TLS settings; `tsc --noEmit` and the subsequent `npm run build` completed successfully. Both homepage and explorer were statically prerendered; APIs are dynamic.
- The focused browser interaction pass confirmed homepage separation, mobile navigation/search and live fallback; no uncaught page errors occurred. An initial hidden-tab fullscreen/live wait timed out before the page was brought forward; the corrected focused pass succeeded.
- The old fullscreen tests below describe the preceding revision. Native fullscreen/F behavior was not re-audited across every device in this revision.

### Lighthouse mobile — production build on localhost

Lighthouse 12.8.2, existing Chrome Profile 1 through its CDP WebSocket, standard mobile simulated throttling, one navigation sample per route. Runs used `disableStorageReset: true` to retain the user's browser state. Results are local lab observations, not PageSpeed Insights/CrUX data or a promise for production users. Earlier samples and final samples may have different tile/cache warmth and are not an isolated before/after experiment.

| Route | Performance | Accessibility | Best Practices | FCP | LCP | TBT | CLS |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `/` | 100 | 100 | 96 | 1.0 s | 1.7 s | 0 ms | 0 |
| `/pantau` | 100 | 100 | 89 | 0.8 s | 1.9 s | 60 ms | 0 |

The measured revision includes the live-only popup and bounded MJPEG relay. No camera auto-plays on either audited initial route; playback performance is a separate observation. Remaining Best Practices findings include standard-resolution external OSM tiles, some small map labels, and a Content Security Policy inspector issue without an attributed source URL. These were not suppressed to inflate the score. The homepage contrast issue found in the first run was fixed. SEO was not audited; pilot noindex remains intentional. Full reports remain ignored in `.local/`.

Chrome permission follow-up: the user's existing `mcp_servers.chrome-devtools.default_tools_approval_mode` was inspected and was already `approve`, with no tool-specific overrides; `--autoConnect` is enabled. No permission value or browser security control was changed. Browser-native connection approval is distinct from the MCP tool permission setting.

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


## Owner-video homepage revision ? 2 November 2026

- Owner video inspected via ffprobe and a contact sheet. Derived asset: H.264 / yuv420p, 480?856, 24 fps, 42.42 seconds, 4,065,989 bytes (original 13,803,455 bytes). No audio track in the silent background copy. Original retained unchanged. The MP4 moov atom precedes mdat for progressive playback. Poster: 10,628-byte WebP.
- Homepage now has original CSS perspective tilt, deliberate cursor-seek mode, a touch/keyboard timeline, playback controls, and scoped dark forest-green / brick-red styling. No Three.js scene or external motion package was added.
- Source-level lifecycle handling includes visibility/idle loading, offscreen/hidden-tab pause, reduced-motion and Save-Data poster-first behavior, queued seeking, error fallback and listener/frame cleanup.
- No new browser interaction check, build, typecheck, lint, full suite or Lighthouse run was performed for this reversible homepage change, following the owner's testing preference. The earlier Lighthouse scores predate this media revision and are not its measured score. Media metadata/container inspection was performed as part of asset preparation. An attempted dev-server start reported EADDRINUSE because the existing project server already occupied 127.0.0.1:3012. It was retained; a focused HTTP check returned 200 with the new motion hero and poster in the rendered HTML. This confirms server rendering, not browser playback or interaction.
- Changes remain local; no commit, Git push or deployment was performed.
# Admin and visitor analytics implementation — 3 November 2026

Implemented the admin interface and access APIs, homepage aggregate statistics, optional coarse geolocation with consent/revocation, private realtime invalidation, and a dedicated-project SQL migration. Supabase SDK versions are pinned and the package lock is updated.

The user explicitly deferred Supabase until after the application work because the CCTV project has not yet been created. The MCP connection inspected during this task points to an unrelated project. No CCTV migration, account provisioning, Auth configuration or deployment was performed there. No production analytics data was collected by this implementation.

No build, typecheck, lint, automated test suite or browser verification was run. Application behavior, SQL execution, RLS/channel authorization and account activation remain unverified at runtime. Documentation and activation dependencies are in `docs/admin-analytics.md`.

## Supabase activation follow-up — 3 November 2026

- The connected MCP project URL matches the dedicated CCTV project `qkxiradqbkboxsvlpgsj`. MCP migration history confirms `20261103041028_cctv_admin_analytics`. A read-only MCP query confirms the owner's active superadmin role and ownership flag; Auth email confirmation and password setup are still pending.
- Chrome DevTools MCP initially could not connect (HTTP 403 / no DevToolsActivePort). Automatic approval review rejected opening Chrome through the shell as “blocked by policy”; the existing browser session subsequently reconnected through MCP without an alternative profile. The dashboard confirmed Site URL `https://pantaujombang.web.id`. Saved and read back the exact redirect URLs `https://pantaujombang.web.id/auth/callback` and `http://127.0.0.1:3012/auth/callback`.
- Disabled public signup through the dashboard. A focused Auth settings request then returned HTTP 200 with `disable_signup=true`, email authentication enabled and anonymous authentication disabled; the dashboard signup switch was off and its Save button disabled after persistence.
- Refreshed a private local recovery link through the Admin SDK for the existing owner account, without sending email or setting a password. It is stored only in ignored `.local/aktivasi-superadmin.txt` and `.local/cctv-owner-activation.json`. The link was not consumed; end-to-end activation remains unverified. The existing local server is listening on 127.0.0.1:3012.
- No build, typecheck, lint, routine application browser checks, full suite, commit, push or deployment was run in this follow-up. Browser use was limited to Auth configuration and its readback. Analytics collection remains disabled locally.

## Reported activation error and login redesign — 3 November 2026

- Reproduced the reported expired-link state with a valid recovery token: the GET handler redirected from 127.0.0.1 to localhost, separating the browser from its session cookie. Replaced automatic GET token consumption with a confirmation page and an explicit same-origin POST. Callback and recovery URLs now retain the browser's Host; client navigation after activation is relative.
- Focused HTTP checks succeeded for repeated preview GETs without token consumption/session creation, explicit POST activation with a session cookie, password-page access on the original host, 410 for a used token, 403 for an unrelated Origin, and callback redirects retaining the original host.
- A focused browser attempt revealed native GET form submission before hydration. Added POST form method and disabled inputs/submit until hydration. The corrected browser flow reached `http://127.0.0.1:3012/admin/password` with the new heading and both password inputs. No password was chosen or submitted. The owner's email is now confirmed; MCP still reported no password after the initial focused HTTP activation.
- Rebuilt the shared auth UI with a local Ringin Contong photo, split composition, existing brand/theme controls, labeled icon inputs, password visibility, recovery/error/success states and Motion state transitions. No dependency was added. Research and license comparison are in `docs/admin-login-design.md`.
- No build, typecheck, lint, full suite, screenshots, general UI/viewport audit, commit, push or deployment. Browser checks addressed the reported activation error only. The advisor also reported leaked-password protection disabled, in addition to the previously documented server-only RLS INFO findings; Auth password policy was not changed in this scope. [Advisor remediation](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection).

## Reported auth hydration mismatch — 3 November 2026

- Root cause: `useReducedMotion()` returned a browser preference during initial hydration that the server could not know. This changed initial transforms and the presence of Motion's implicit button tabindex.
- `components/admin/auth-form.tsx` now applies that preference only after the existing hydration readiness snapshot changes. The submit button declares its tabindex explicitly, with -1 while unavailable and 0 when enabled. Reduced-motion behavior remains available after hydration; no warning suppression was added.
- Focused full reloads of `/admin/password` in the connected Chrome session found zero hydration error messages with reduced motion enabled and with no motion preference. Both reached the ready form with an enabled submit button and tabindex 0. The temporary motion emulation was removed and the page reloaded with the user's system preference restored. No password was entered or submitted.
- No build, typecheck, lint, full suite, deployment or unrelated UI audit was run.

## Visitor UI and data provenance — 3 November 2026

- Read-only Supabase MCP inspection confirmed the dedicated project and zero stored events, sessions, daily rows and shared locations. `cctv_public_stats()` returned online/today/visits = 0 and startedAt = null. The local public API returned matching counts; analytics config remained disabled.
- Public statistics and admin summary now include collection status computed from the same server prerequisites as event acceptance. Local API readback returned collection.enabled=false and reason=local. No analytics events were inserted to populate the UI.
- Read-only requests to the production domain's analytics config and public statistics endpoints returned 404. This revision is not deployed and production visitor recording has not been demonstrated. Zero local/database counts must not be described as measured zero production traffic.
- Upgraded public metric cards and admin visitor cards, chart selection/daily table, activity list, collection/source explanation and optional location summary. Added desktop/mobile styling and existing Motion transitions without new dependencies. Actual snapshot values crossfade without synthetic count-up values. Retained previous-report range labels while a different range is loading.
- No build, typecheck, lint, automated suite, screenshot or general browser/viewport audit was run. No commit, push, deployment or production recording activation. See docs/visitor-data.md for definitions, evidence and the verification procedure.

## Reported CTA contrast and shared component audit — 3 November 2026

- Reproduced the header Mulai pantau problem through Chrome computed styles and CSSOM: an unlayered global anchor reset overrode the layered Tailwind text-color utility on Button asChild links. Moved the base element reset into @layer base; the CTA now uses white on dark green in light mode and dark green on mint in dark mode, with calculated color-pair ratios 7.58:1 and 8.37:1.
- Reviewed all six shared UI component source files. Refined Button, Input, Badge and Dialog; retained the existing Select/Tooltip wrappers. Added valid secondary/destructive token pairs, removed broad variant overrides and undefined blue hover token references, strengthened input boundaries, and made native Button default to type=button while preserving explicit submit.
- Focused Chrome color checks covered homepage, camera list, admin overview, privacy, login and the mobile filter dialog in both themes. The inspected interface text had no contrast failures under the check's assumptions. Decorative aria-hidden content, screen-reader-only text and disabled controls were excluded. Token hover/disabled pair calculations are not a claim that every interactive state was exercised.
- At 390 px, homepage and admin overview had no page overflow; the camera list and filter dialog were also checked at that width. Temporary viewport emulation was removed and the original theme preference was retained. This does not prove physical-device behavior or contrast against every video/image background.
- No build, typecheck, lint, full suite, Lighthouse, all-camera playback test, account form submission, commit, push or deployment. Existing homepage illustration/motion was retained. No dependency was added. Research, license comparison and scope limits: docs/component-audit.md.

## Authorized production publication — 3 November 2026

- Pushed implementation 406e8c6 and build fix 6b83e78 to origin/main. Located the actual production project pantaujombang in losta-mastas-projects; the Vercel MCP account and old ignored .vercel link pointed to a different account/project. Used the authenticated Chrome Reza dashboard for that production project's environment settings and verified its Git integration and domain. Corrected the ignored local link.
- Configured seven Production-only variables, with server keys/signing secret stored as Secret and NEXT_PUBLIC configuration as Config. Local collection remains disabled. No credentials or activation links were committed.
- The first remote build exposed TS7006 in the realtime subscribe callback. Added the SDK's status type; npx tsc --noEmit completed without diagnostics. Deployment dpl_6USYGW7hGLo7o26fefb6zvAACe9K reached READY on 6b83e78 and was verified as the project's production deployment.
- Domain config/public stats/login returned HTTP 200. Production collection is active. Verified an authenticated production dashboard session without email or password changes.
- An actual visible Chrome visit changed the database/API from zero to online=1, today=1, visits=1. Reloading the same browser produced two page-view events without double-counting visitor/session. WebSocket changed frames were observed and dashboard summary completed 2710 ms after a message in the measured sample. The activity row appeared without manual reload. After the verification visitor window was closed, MCP showed online=0 while today/visits remained 1.
- These are bounded production checks, not a latency/load guarantee. Public counters retain 30-second polling/CDN cache and can lag behind admin realtime. No full suite, lint, location-permission submission, account changes or all-camera playback check. Details: docs/deployment-2026-11-03.md.
