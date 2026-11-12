# Mobile navigation and map loading repair ? 11 November 2026

## Scope

User reports map-entry stutter and disappearing bottom navigation after tapping Map again and then Home. Work remains local; no fresh push/deploy command was given for this repair.

## Diagnosis

- Reproduced on mobile DOM: tapping the active Map restarted mapEntrySequence, mounted a full-viewport z-index 2000 loading portal, and made the dock fail hit-testing. Buttons themselves retained opacity 1; the overlay covered them.
- Home used an entry modal on every route mount, interrupting in-app returns. Shared navigation also retained page-owned controller state across path changes.
- Touch feedback used React state and Motion gestures while route/map work competed for the main thread. Initial map entry enforced 600ms and warm returns replayed loading.

## Implementation

- mobile-nav.tsx: page-scoped controllers, no guessed active Map before registration, repeated current/pending destinations ignored with a synchronous ref, correct cancellation when a newer destination is chosen, Map route prefetch. Weather re-tap still opens its controlled sheet. Press feedback moved to CSS transform transitions; no persistent inline gesture opacity/transform.
- mobile-nav.css: touch feedback uses transform only, 140?160ms; keyboard/reduced motion disables transitions.
- floating-viewer.tsx: removed replay sequence, map instance stays mounted across list/map changes. First Leaflet mount is deferred until the lightweight loader can paint; state update is a transition.
- map-loading.tsx/CSS: memoized artwork, no artificial minimum wait, no loader for a ready map, exit 180ms. On mobile the portal stops above the 104px dock/safe-area zone, keeping all five destinations usable while loading.
- home-welcome.tsx: introduction stays on direct entry/refresh; internal route returns skip the modal using route context from the root provider.

## Actual checks

- Targeted DevTools DOM/style and interaction checks, no CUA, snapshots, screenshots, full suite, or production deployment.
- Baseline reproduced: repeat Map showed loader=true and dockHittable=false. Fixed repeated Map produced zero additional loading mounts and kept the same map DOM node.
- Map ? Camera ? Map at normal CPU: correct active destinations, same map node, no loading replay, all five items visible/hittable. Home return and repeated Home kept the same document and showed no entry modal.
- 390?844 under CPU 4? and Slow 4G: a real cold entry mounted CSS loader animations; loader bottom and dock top both measured 740px, with all destinations hittable. Development route startup still produced long tasks of roughly 58?97ms; this does not establish device-level 60fps.
- 320?667 under CPU 4?: initial loading stopped at y=563, leaving dock exposed; repeat Map kept the instance and no loading replay after readiness. Rapid list/map reversal returned to Map while keeping navigation available.
- 844?390 with reduced motion: dock fit the viewport, buttons remained visible/hittable, press transition measured 0s.
- Console checks recorded no application errors; Next dev compiled via hot reload. Fast Refresh performed full reloads while context exports changed during implementation, which are development-only events. git diff --check scope clean.

## Files/skills already read

mobile-nav.tsx/CSS, FloatingViewer, CameraMap initialization, map-loading.tsx/CSS, ViewportLoading, HomeWelcome, route artwork CSS, camera cards and health hook. Animation Performance skill read; responsive, React practices, animate and local Next Link documentation were available from earlier work. No need to repeat these reads.

## Preview

http://127.0.0.1:3012/pantau (dev/hot reload). Production remains unchanged until an explicit publish command.

## Final state after pending-click guard

A synchronous pending-target ref now deduplicates repeated requests even within the same event/render turn; a newer destination can replace an earlier pending one. Final check at 390x844: ten Map taps kept the same map node and added 0 loaders; ten Home taps arrived at `/` with Beranda active, same document, no intro modal, all five buttons visible and hittable, 0 additional loaders and no render/console errors. Final scope diff check completed without whitespace errors. No local production build/typecheck/full suite was added. No commit, push or deploy was performed for this repair.

## Desktop loading follow-up

- `MapLoading` is a sibling before the workspace, outside the sidebar layout. `ViewportLoading` portals it to `document.body` after hydration.
- At widths of 900px and above, `data-map-loading` hides the workspace with visibility hidden, opacity 0 and pointer-events none. The desktop workspace is also inert until loading finishes.
- Loader cleanup schedules focus restoration for the next animation frame and checks that the destination is still connected.
- Prior-session targeted DevTools results supplied in the continuation: at 1024x768, the loader covered the viewport, the workspace was hidden with opacity 0 and became inert; after loading it returned to visible/opacity 1 with inert false and the map present. At 390x844, loading ended at y=740 and all five navigation destinations remained tappable. The recorded console query returned no messages. These checks do not establish keyboard focus restoration; the recorded focused=false result remains inconclusive.
- Continuation work reviewed the existing source and recorded this checkpoint. No additional code changes, browser checks, tests, build, typecheck, commit, push or deployment were performed.
