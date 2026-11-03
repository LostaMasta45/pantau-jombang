# Mobile camera panels and dialogs

## Diagnosis and direction

The camera sheet previously capped its height at 60% of the content area and put
the heading, video and actions in one scroll container. At 390 × 844, the action
row extended below the visible panel. Mobile dialogs also retained Tailwind's
individual `translate: -50% -50%`, despite resetting `transform`, which displaced
the sheet above and to the left of the viewport.

Keep the existing brand and Radix foundation. Prioritize the complete title,
uncropped camera image and a single action row. Limit scrolling to supplemental
camera details or dialog content; keep dialog headers and final actions outside
that scroll area. On short landscape screens, use the available screen for the
camera with a close button that restores the application navigation.

## Component comparison

Documentation and license files were read on 2 November 2026. External demo
interactions were not tested, and no external component source was copied.

| Candidate | Access and license | Integration and decision |
| --- | --- | --- |
| [Radix Dialog](https://www.radix-ui.com/primitives/docs/components/dialog) | Public docs/source, free; [MIT](https://github.com/radix-ui/primitives/blob/main/LICENSE). Existing license notice retained in `licenses/Radix-LICENSE.txt`. | Selected for existing filter/about dialogs. The installed `radix-ui` package handles focus, dismissal and modal semantics; project CSS supplies the mobile layout. Small adaptation, no new provider or dependencies. Camera preview remains a nonmodal panel so the map remains usable. |
| [shadcn Drawer](https://ui.shadcn.com/docs/components/base/drawer) | Public component docs/source, free; [MIT](https://github.com/shadcn-ui/ui/blob/main/LICENSE.md). | Bottom-sheet composition inspired the fixed header/body/footer layout. Adopting its drawer implementation would introduce a different drawer foundation; unnecessary for these existing panels. No installation or copied source. |
| [React Aria Modal](https://react-aria.adobe.com/Modal) | Public docs/source, free; [Apache-2.0](https://github.com/adobe/react-spectrum/blob/main/LICENSE). | Focus and mobile modal patterns are relevant, but `react-aria-components` and custom styling would duplicate the installed Radix foundation. More integration work without a benefit for this fix; not installed. |

## Implementation

- `components/camera-detail-panel.tsx`: heading remains outside the player body;
  the player stays mounted when presentation changes.
- `components/camera-player.tsx`: compact mobile toolbar, accessible names, and
  a separate scroll area for supplemental controls and information.
- `components/viewer.tsx`: camera ID context and dialog header/body/footer groups.
- `app/pantau/explorer.css`: viewport-aware sheet sizing, landscape composition,
  semantic theme tokens, touch targets and the mobile `translate` reset.

No new dependencies, backend changes or deployment.

## Targeted verification

Used the connected Chrome DevTools browser for the reported layout problem:

- Before: at 390 × 844, the camera action row extended to y=838 while the
  sheet's visible body ended at y=742.
- After: title, image and primary actions fit inside the sheet at 390 × 844
  and 320 × 568, with no document horizontal overflow in those observations.
- At 844 × 390, checked expanded camera mode and opening camera information;
  the heading and primary actions remain visible and supplemental content scrolls.
- At 320 × 568, filter dialog bounds are x=0..320 and y=12..568 after resetting
  `translate`. Its header/footer fit while the middle content scrolls. Before
  that reset, its origin was x=-160, y=-266.

Chrome DevTools stopped responding during an additional screenshot, so the final
visual check of the About dialog and the desktop/tablet boundary was not completed.
The About dialog uses the same header/body/footer layout as the checked filter.
No build, typecheck, lint, full suite or unrelated browser audit was run. Device
emulation does not verify a physical phone or its virtual keyboard.

## Follow-up: dark fullscreen controls and camera availability (3 November 2026)

- Updated `components/baru/camera-player.tsx` and `app/pantau/explorer.css`:
  Jeda/Putar and Detail remain readable on narrow screens; Lainnya is now
  labelled Detail. Native fullscreen has explicit dark control surfaces and
  readable disabled states. The existing fullscreen-contained Radix portal is
  retained.
- Added `lib/camera-health.ts`, `components/baru/use-camera-health.ts` and
  `app/api/camera-health/route.ts`. Opening the map checks current snapshots in
  batches of four, retries failed cameras once and caches results for 90 seconds.
  There is no every-second polling. A shared session failure leaves unknown
  cameras unclassified. Player success/failure updates the same map state;
  pausing does not mark a camera unavailable.
- `components/baru/camera-map.tsx` uses red markers with a cross for failures,
  preserves the red state when selected and adds a legend and status tooltips.
  Unchecked cameras retain category colours and say Belum diperiksa.
- Targeted Chrome DevTools DOM/style checks confirmed native fullscreen in dark
  mode, readable Jeda and Detail controls, a menu inside the fullscreen element,
  and pause changing the phase to paused and the action to Putar. No screenshots
  or visual verification were used. At an emulated width of 360px, Jeda and
  Detail labels were visible and the action row had no horizontal overflow.
  The new endpoint initially returned 403
  locally; matching Origin against the request Host fixed it (subsequent 200).
- Current source checks: cameras 120, 121, 122, 128, 129, 131 and 173 returned
  snapshots; camera 130 failed both attempts. Camera 130 has no catalogue
  coordinates, so no map position was invented for it. Results are time-specific.
- Read the React performance skill and local Next.js CSS, route-handler and
  client-component guides. No build, typecheck, lint, full suite or deployment.
