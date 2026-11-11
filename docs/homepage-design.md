# Restored homepage weather motion — 11 November 2026

Chrome reported prefers-reduced-motion: reduce, and HomeWeatherSummary passed still=true to WeatherSkyArt, freezing every weather element. The homepage now owns scoped CSS transform/opacity loops with normal and small, slow reduced-motion variants. Its existing useInView toggles animation-play-state so offscreen loops pause without restarting their phase. The shared artwork's Motion loops remain still in this card; other loading scenes retain their existing Motion behavior. Added motion markers and CSS phase offsets to the shared SVG elements. The ray rotation stays disabled in reduced motion while the sun, cloud, rain and ripples gently move.

Targeted Chrome DevTools checks on the local homepage confirmed eight reduced-motion animations changing transforms/opacity, all nine normal-mode animations advancing with changed styles, and all loops paused offscreen. Emulation was restored afterward. TypeScript exit 0. These were DOM/animation-timeline checks, not visual screenshot inspection or a physical-device performance benchmark; a background-tab frame sample was discarded. No build, full suite, push or deploy. Guides read: Animate, Animation Performance and MDN animation-play-state; the React and Next.js guidance already read in this session was reused.

# Restored 3D interaction and smaller desktop branding — 11 November 2026

A local fixed-framing upgrade removed OrbitControls and disabled canvas pointer events, which also removed mouse interaction. OrbitControls is restored: left drag / one finger rotates; right drag, Shift + drag or two fingers pans. Focused arrow keys pan, Shift + arrows rotate, and Home or the visible Reset sudut button restores the fitted upright view. Tilt and pan have limits; wheel scrolling stays with the page. Automatic model rotation pauses immediately during pointer interaction, then eases back in after 1.8 seconds. Resize preserves the chosen angle and scales its distance to the new frame. Controls and listeners are disposed on unmount. Space below the canvas is reserved for its gesture hint and reset button.

Desktop header branding is reduced from 152px to 128px without tagline (148px to 124px with tagline), with matching Image sizes. Existing mobile widths remain. Chrome DevTools on the existing local Chrome tab confirmed the ready canvas receives pointer events, the center hit target is the canvas, synthetic left/right pointer drags change the rendered model-view matrix, reset restores the baseline matrix, and the desktop logo measures 128px. These are targeted DOM/WebGL checks, not visual screenshot inspection or physical-device input tests. TypeScript completed with exit 0. No build, full suite, push or deploy. Guides read: Three.js interaction, Vercel React best practices, installed Next.js server/client components, and official OrbitControls documentation.

# Interactive Ringin Contong GLB - 3 November 2026

Color correction: the supplied GLB assigns white (`#ffffff`, Material_11) to `Green_Corrugated_Tank_Drum`. `lib/landmark-materials.ts` now corrects this specific drum to reference green (`#00703e`, sampled from the original illustration), before geometry batching. White ribs/trim and the other materials are preserved. The supplied and served GLB binaries remain unchanged. Three.js material/color guidance was consulted for this fix.

Focused color regression check executed against the actual GLB and `applyLandmarkMaterials`: reproduced white drum, confirmed corrected green `#00703e`, and confirmed all 13 other materials unchanged. Homepage returned HTTP 200. Chrome DevTools again timed out connecting; rendered color has not been visually verified. No broad checks were run.

The homepage mounts `HomeLandmarkModel` inside the existing `HomeLandmark` artboard. The owner's original GLB is served unchanged from `public/models/menara-ringin-contong.glb` (745,196 bytes). `lib/landmark-scene.ts` lazily loads Three.js and batches the static model's 334 meshes into 14 material groups. Mouse/touch orbit, pan and zoom remain. Autoplay ramps smoothly to a slow turn (approximately 200 seconds per revolution, 600 seconds with reduced motion), pauses during interaction, and resumes gradually 1.8 seconds after release. Rendering stops offscreen and in hidden tabs; resources are disposed on unmount. The existing PNG remains as the loading/error fallback. Touch gestures are confined to the canvas; the rest of the page remains scrollable.

Final presentation: play/pause, reset and retry buttons are removed. Mobile only (760px or narrower) shows three small gesture hints: one finger to rotate, two fingers to pan, pinch to zoom. Desktop has no visible tutorial. Side decoration is reduced to a soft halo, one orbit with green/red satellites, one small gold accent and the existing footprint. Floating note cards, the extra orbit, large background lettering and side labels are removed.

Focused verification requested by the owner: GLTFLoader successfully parsed the served asset (334 meshes, 14 materials; dimensions 11.43 x 26.58 x 11.43). The local homepage returned HTTP 200 with both the model component and ornaments. The GLB URL returned HTTP 200 and exactly matches the supplied binary. Chrome DevTools MCP timed out twice connecting to the existing browser; actual mouse/touch interaction and visual playback remain unverified. No build, typecheck, lint, E2E or full test suite ran. Source changes are local, with development server at http://127.0.0.1:3012/; no deployment performed.

Final autoplay/UI refinement was inspected in source only; no new tests, browser checks, build, typecheck or lint ran, following the owner's testing preference. Earlier focused color/model/HTTP checks above remain the checks actually performed. Only homepage/model changes and their dependencies are included for commit/push; unrelated analytics/privacy and `/baru` changes remain in the working tree.

Guides already consulted: Motion router, Animate, Three.js interaction/loaders/fundamentals/geometry/material resources, Vercel React best practices, installed Next.js lazy-loading and server/client guides, and official OrbitControls/GLTFLoader/Color documentation.

# Homepage motion restored - 3 November 2026

The local editorial redesign below was reverted after the owner reported that it replaced the original moving homepage with manually selected image slides. The public site at https://pantaujombang.web.id/ still serves `HomeLandmark`, with the floating Ringin Contong illustration, rotating orbits and floating notes. `app/page.tsx` and `app/home.css` now use that original homepage again. The shared updated `BrandLogo`, `PublicVisitorStats`, global visitor analytics, privacy link and admin link are retained. No analytics backend or database changes were needed.

The removed local design is backed up under `.local/home-motion-recovery/`. Its components remain on disk but are no longer mounted on the homepage. This recovery changes local source only; it does not publish a deployment.

Focused recovery verification: the local homepage returned HTTP 200 with the original hero heading and `HomeLandmark` markup, no slide selector, updated branding and visitor statistics. The served stylesheet includes the original orbit and floating keyframes and infinite orbit rule; `app/home.css` exactly matches the original committed source. Chrome DevTools MCP and direct Playwright attachment to the existing Chrome session timed out, so visual playback was not verified. No build, typecheck, lint or full test suite was run. The local development server is available at http://127.0.0.1:3012/.

The following records the superseded local design for history.

# Homepage and logo update — 3 November 2026

The shared logo uses the owner's colored PNG in light mode and newly supplied white PNG in dark mode. Both are cropped to their visible artwork, resized onto matching transparent canvases and served as WebP. CSS follows the application's saved theme, including manual theme changes. There is no logo background, padding, border or enclosing shape. The dark footer explicitly uses the white logo in either page theme. The original circular favicon remains.

The homepage replaces the earlier orbit composition with an editorial hero, an interactive Ringin Contong canvas, integrated location search, an asymmetric camera selection, numbered instructions and a source attribution panel. The existing search URLs, camera IDs, favorite destination, visitor statistics, privacy links and independent-viewer notices are retained. Illustration, documentation photographs and dated CCTV archives have distinct labels. No preview is described as a live feed.

## Component research and decision

Documentation/source were compared; external demos were not interactively audited.

| Candidate | Use considered | Decision |
| --- | --- | --- |
| [Motion Primitives In View](https://motion-primitives.com/docs/in-view), [public source](https://github.com/ibelick/motion-primitives/blob/main/components/core/in-view.tsx) | Once-only section reveals | Inspiration only. Local IntersectionObserver and WAAPI preserve server-rendered visibility and avoid another wrapper dependency. The documentation endpoint returned 403; its indexed documentation and public source were readable. No component source was copied and no license claim is made for imported code from this collection. |
| [Magic UI Blur Fade](https://magicui.design/docs/components/blur-fade), [free collection MIT license](https://github.com/magicuidesign/magicui/blob/main/LICENSE.md) | Staggered image/text entrances | Not installed. Kept the hierarchy idea but omitted animated blur and copied no source or demo media. Premium offerings are separate. |
| [React Bits Spotlight Card](https://reactbits.dev/components/spotlight-card), [MIT + Commons Clause license](https://github.com/DavidHDev/react-bits/blob/main/LICENSE.md) | Pointer-responsive feature cards | Not installed. Lighting effects add little to location discovery and touch navigation. This is not a plain MIT collection. No code copied. |

Implementation uses local components, existing Next Image and the installed MIT-licensed Motion package. [AnimatePresence](https://motion.dev/docs/react-animate-presence) crossfades manually selected city views; [LazyMotion](https://motion.dev/docs/react-lazy-motion) loads animation features separately. Existing Motion license notice remains in `licenses/Motion-LICENSE.md`. No dependencies were added.

Motion purpose: make occasional homepage entrances and view changes understandable. Reveals run once using transform and opacity for 600 ms, with 50–60 ms stagger and the existing strong ease-out curve. View changes use 250 ms transform/opacity transitions. Keyboard-initiated view changes are immediate; reduced motion skips reveal movement and switches views immediately. Fine-pointer hover feedback uses CSS transitions. Timers are unnecessary; observers, animations and preference listeners are cleaned up on unmount. Functional links and content remain accessible without reveal JavaScript.

## Focused verification

The reported logo issue was checked in connected Chrome (Profile 1 / Reza). At a 1440 px desktop viewport, the white logo was visible in dark mode with a 148 px width; its wrapper had a transparent background, zero padding and zero corner radius. At a 390 × 844 mobile viewport, the logo measured 116 px and changing to light mode displayed the colored asset. No horizontal page overflow was observed at those sampled widths. The interactive view buttons changed their selected state and displayed documentation photography. Console inspection reported no errors; development preload/reduced-motion warnings were present.

No production build, typecheck, lint or test suite was run. These focused observations do not verify every breakpoint, physical device or sustained animation performance. The local development preview remains at http://127.0.0.1:3012/; nothing was published.
