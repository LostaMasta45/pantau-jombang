# Visible weather motion and mobile manifesto refinement — 11 November 2026

Follow-up homepage thumbnail fix: `.home-camera-grid` now uses three equal columns at the wide breakpoint, and `.home-camera-photo` does not flex-shrink. Production-preview DOM measurements at 1920px found all three cards 453.33px wide / 495px high and photos 437.33 × 328px within subpixel rounding. Weather-map changes, build evidence and the current preview PID/link are recorded in `docs/cuaca-jombang.md` (11 November section).

Follow-up requested a build and web-server link. `npm run build` with NEXT_DIST_DIR=.local/next-home-preview completed with exit 0. Its production server runs at http://127.0.0.1:3013/ (PID 11276), separate from the development server on 3012. HTTP verification returned 200 with the replacement manifesto card, no manifesto logo and the weather component present. Build/server logs are .local/home-preview-build.log and .local/home-preview-server.log; build-generated changes to next-env.d.ts and the two preview-only tsconfig includes were reverted while preserving prior local configuration. No public deployment was requested in this follow-up.

The owner reported that the published weather illustration still looked static. Targeted production inspection confirmed reduced-motion loops were running while the illustration was in view, but cloud travel was below 2px in the short sample. The reduced variant now uses a visibly drifting cloud (16 SVG units total), small sun drift, slow 72-second ray rotation, staggered falling rain and expanding ripples. It still animates only transform/opacity and pauses offscreen. The normal variant is unchanged.

The owner also reiterated removal of the mobile logo in the Ijo Abang / Dekat di hati block. The replacement manifesto card in the working tree had not been included in release a5eb20d, so production still used the old logo-bearing block. Keep the replacement source in app/page.tsx, app/home.css, app/theme.css and components/home-manifesto-card.tsx together when publishing this request. Mobile refinement removes the card shadow, reduces the title and statistic sizes, and tightens the catalog panel with a small two-tone rule and restrained spacing. There is no logo element in the replacement block.

Local Chrome viewport emulation at 390 × 844 with reduced motion confirmed zero logo/image nodes in the manifesto, a 35.1px title, a 343px card and no document overflow. All nine weather elements changed transforms/opacity; cloud travel was 9.09 screen pixels over 2.3 seconds. These were targeted DOM/style checks, not screenshot inspection or a physical-phone benchmark. Emulation was restored. No new TypeScript/build/full-suite run for the CSS changes, no push or deploy. Skills reused: Animate, Animation Performance, React best practices and the installed Next.js guide; Responsive was read for this request.

# Restored homepage weather motion — 11 November 2026

Chrome reported prefers-reduced-motion: reduce, and HomeWeatherSummary passed still=true to WeatherSkyArt, freezing every weather element. The homepage now owns scoped CSS transform/opacity loops with normal and small, slow reduced-motion variants. Its existing useInView toggles animation-play-state so offscreen loops pause without restarting their phase. The shared artwork's Motion loops remain still in this card; other loading scenes retain their existing Motion behavior. Added motion markers and CSS phase offsets to the shared SVG elements. The ray rotation stays disabled in reduced motion while the sun, cloud, rain and ripples gently move.

Targeted Chrome DevTools checks on the local homepage confirmed eight reduced-motion animations changing transforms/opacity, all nine normal-mode animations advancing with changed styles, and all loops paused offscreen. Emulation was restored afterward. TypeScript exit 0. These were DOM/animation-timeline checks, not visual screenshot inspection or a physical-device performance benchmark; a background-tab frame sample was discarded. No build, full suite, push or deploy. Guides read: Animate, Animation Performance and MDN animation-play-state; the React and Next.js guidance already read in this session was reused.

# Restored 3D interaction and smaller desktop branding — 11 November 2026

The fixed-framing upgrade below removed OrbitControls and disabled canvas pointer events, which also removed mouse interaction. OrbitControls is restored: left drag / one finger rotates; right drag, Shift + drag or two fingers pans. Focused arrow keys pan, Shift + arrows rotate, and Home or the visible Reset sudut button restores the fitted upright view. Tilt and pan have limits; wheel scrolling stays with the page. Automatic model rotation pauses immediately during pointer interaction, then eases back in after 1.8 seconds. Resize preserves the chosen angle and scales its distance to the new frame. Controls and listeners are disposed on unmount. Space below the canvas is reserved for its gesture hint and reset button.

Desktop header branding is reduced from 152px to 128px without tagline (148px to 124px with tagline), with matching Image sizes. Existing mobile widths remain. Chrome DevTools on the existing local Chrome tab confirmed the ready canvas receives pointer events, the center hit target is the canvas, synthetic left/right pointer drags change the rendered model-view matrix, reset restores the baseline matrix, and the desktop logo measures 128px. These are targeted DOM/WebGL checks, not visual screenshot inspection or physical-device input tests. TypeScript completed with exit 0. No build, full suite, push or deploy. Guides read: Three.js interaction, Vercel React best practices, installed Next.js server/client components, and official OrbitControls documentation.

# Smaller mobile header logo — 11 November 2026

Mobile homepage logo is now 92px wide (96px with tagline), reduced from 112/116px. Compact map/weather branding is 76px instead of 84px. Image `sizes` matches these CSS widths. The mobile homepage header is 68px with tighter vertical spacing; desktop logo sizes and the 44px minimum tap target remain. Chrome DevTools at 390 × 844 measured logo 92 × 45px, header 68px, tap height 45px, and no horizontal overflow. No screenshot, build, typecheck or full suite was run for this small sizing change. Changes are local and unpublished. Next.js Image sizes guidance was read; the responsive skill guidance from this session was reused.

# Fixed upright 3D framing — 11 November 2026

The Ringin Contong model now keeps a fixed camera angle and center. OrbitControls, wheel/pinch zoom, pan, tilt, keyboard controls and their gesture hints were removed, so ordinary page scrolling cannot move the camera into the roof. The model alone turns around its upright Y axis: one revolution in about 180 seconds, or 600 seconds with reduced motion. Speed eases in; rendering still pauses offscreen/in hidden tabs and resumes without a time jump.

`lib/landmark-framing.ts` centers the real GLB and fits its full rotating silhouette with a margin. Resize recomputes framing instead of preserving an accidental zoom. The canvas does not receive pointer gestures and normal page scrolling remains available. Existing unrelated homepage changes are preserved.

Focused verification for the reported clipping issue: all 19,376 model vertices stayed within the camera frame at 72 yaw angles and five aspect ratios (including a very narrow .35 view). Chrome DevTools MCP on Reza Chrome confirmed the upright complete tower from a cropped canvas capture. Desktop pixel checks retained about 6.8% top / 3.2% bottom margin after extreme wheel/drag/arrow input; automatic rotation was observed with p95 frame interval around 6 ms in the short desktop sample. Mobile emulation 390 × 844 showed the ready 343 × 362 canvas, about 6.6% top / 3.3% bottom margin, no gesture capture and no horizontal overflow. This is viewport emulation, not a physical-phone benchmark.

TypeScript exit 0 and whitespace check passed. No build, full suite, push or deploy for this change. Diagnostic scripts/logs are local: `.local/test-landmark-framing.mjs`, `.local/landmark-typecheck.log`. Guides read: Three.js fundamentals/animation and the installed Next.js lazy-loading guide. The earlier interaction notes below are superseded by this update.

# Published homepage, mobile 3D and explorer loading ? 4 November 2026

Commit adaad2f7d70ba1a3182a228e498f1a03ac3619d2 was pushed to main. Vercel deployment dpl_2eHDB43g6LAbofXLrNzHuSZZzJT7 is READY, production, with pantaujombang.web.id assigned. This release includes the previously local homepage welcome and shared camera loader, direct 3D without the PNG fallback, early optimized GLB preload, live homepage previews, removal of the custom location dialog, and a new responsive desktop/mobile footer. Automatic geolocation prompts on entry are also removed; silent refresh remains limited to an existing granted choice and browser permission. Privacy text reflects this behavior.

The welcome uses session key pantau:welcome:mosaic:v2. It plays for 3.2 seconds plus a 240ms exit, or 1.2 seconds with reduced motion, instead of disappearing after two frames or skipping reduced-motion visitors. Entry and Escape remain available. Peta loading uses the shared camera artwork while the map module/initial tiles load; camera playback uses it until the first decoded image.

Targeted production Chrome DevTools checks on the existing Reza Chrome session: at 390px the opening was observed open then closed after 3441ms, one ready WebGL canvas, zero landmark PNG/poster nodes, light initial theme, optimized model preload, no horizontal overflow, zero automatic geolocation calls with a simulated fresh location preference and no extra dialogs. At 1440px the new footer had three grid columns, four navigation links, loaded logos and no old footer element or overflow. On /pantau?camera=170 both map and camera loading artwork were observed; map loading dismissed, camera reached connected with a decoded image and its loader unmounted. Reduced-motion opening was checked locally at 390px: opened and closed after 1357ms. These are DOM/network and viewport-emulation checks, not screenshot inspection or a physical-phone benchmark.

No separate local build, lint, typecheck or broad test suite ran. Vercel's production build succeeded. Unrelated camera catalog/snapshot edits, local build configuration, preview routes and original image source assets were preserved outside the release. Skills read: Motion, Animate, Three.js loaders, Responsive, and the React best practices skill reused from the preceding task; installed Next.js server/client and hydration guides were consulted. Older notes below are historical.

# Homepage and camera loading integration - 4 November 2026

The owner approved applying concept 03 to the actual homepage and concept 01 to all live camera loading states. `app/page.tsx` now mounts `components/home-welcome.tsx`: a native modal with the red/green mosaic, shown once per tab session (`pantau:welcome:mosaic:v1`). It offers immediate entry, replay and theme switching; Escape closes immediately. Automatic dismissal waits for 3.2 seconds and page load, with a 4.8-second upper bound plus a 240ms fade. Reduced-motion users enter directly. Scroll/focus and timers/listeners are restored/cleaned up. No intro is mounted globally on the map pages.

Concept 01's exact CCTV artwork is shared in `components/camera-loading-art.tsx` and CSS, using Motion's animation API and a reactive reduced-motion preference. `components/camera-loader.tsx` now supplies the same loader to homepage live cards, the current `/pantau` and `/baru` player (through the compatibility export in `components/baru/camera-loader.tsx`), and the legacy player. Artwork adapts to viewport container size. It is mounted only while connecting and disappears on first decoded image; existing unavailable/retry/paused states and playback behavior are retained. Production welcome has no preview label; `/loading` retains all four previews and replay/fullscreen controls.

Source review only for this integration: no browser, screenshots, build, lint, typecheck or tests ran. No deployment. Previously read Motion/Animate, Vercel React and installed Next.js guides reused. Earlier notes below are historical.

# Loading motion lab: selected concept 03 - 4 November 2026

The owner selected the third `/loading` concept, **Empat sudut**, for further improvement. `components/loading-preview.tsx` now presents four animated concepts with per-card replay, replay-all, theme switching and a native fullscreen preview dialog. `components/home-loading-screen.tsx` and its CSS contain the visuals. The homepage has not been changed to mount a selected loader.

Concept 03 now uses the existing heritage red (`--theme-secondary`, including its dark-theme value) alongside green and gold. Its detailed four-feed control-room frame includes moving traffic/pedestrians, the Ringin Contong landmark, scanner passes, coordinated red camera focus and channel indicators on a 6.4-second loop, and a central pulsing CCTV node. Fullscreen mobile sizing stays within the available width. Motion animates transform/opacity, with gentler fades for reduced motion. Replay/fullscreen/theme controls remain available; there is no pause button.

Source review only for this update. No browser, screenshots, build, lint, typecheck or tests ran; no deployment. Skills already read: Motion router, Animate/Recipes, Vercel React best practices; relevant installed Next.js client and CSS guides. Earlier preview/verification notes below refer to the previous implementation.

# CCTV welcome introduction - 4 November 2026

Latest steering: the owner asked to preview at `/loading` first. The introduction has been removed from the global layout and is mounted only on `app/loading/page.tsx` through `components/loading-preview.tsx`. This preview ignores session history, starts on every visit, and offers a replay button after the animation closes. It respects reduced motion and does not mark the normal intro as seen. The homepage currently has no welcome overlay.

The reported stopped development server was started as a hidden background Node process on port 3012 (PID 8380 at startup; logs `.local/next-dev.log` and `.local/next-dev-error.log`). Focused verification: `GET http://127.0.0.1:3012/loading` returned HTTP 200 with both the intro and replay markup. No browser playback, build, lint, typecheck or test suite ran.

`components/welcome-intro.tsx` and its stylesheet add a full-screen dark emerald CCTV introduction through `app/layout.tsx`. It opens on the first public entry (`/`, `/pantau`, or `/baru`) per tab session, with a moving CCTV illustration, rotating lens orbits, focus markers, a vertical scan, staggered PANTAU/JOMBANG lettering and a decorative time track. This is a brand introduction, not camera connection progress. Existing homepage/3D/analytics work is preserved.

The sequence runs for 2,400 ms, followed by a 240 ms opacity exit. CSS animates transform/opacity using existing easing tokens, with no new dependency. A native modal dialog provides background inertness and keyboard focus containment. The visible skip button and Escape close immediately. Scroll state and focus are restored; timers and preference listeners are cleaned up. Reduced-motion users enter directly. Session storage is optional, with an in-memory fallback for client navigation. Without JavaScript the closed dialog does not block the page.

Source review only. No browser, screenshots, build, typecheck, lint or automated tests ran, following the owner's testing preference. Actual visual playback has not been verified. Not deployed. Skills/guides read this session: Motion router, Animate and relevant Recipes, Vercel React best practices, installed Next.js server/client and CSS guides.

# Interactive Ringin Contong GLB - 3 November 2026

## Latest homepage camera update

The three cards under “Satu kota. Banyak cerita.” now use `HomeCameraPreview` with the existing `/api/playback` MJPEG stream at 5fps, replacing the archived snapshot images. The LIVE badge appears only after the stream has a decoded first frame. Connecting/unavailable states never substitute an archive image; unavailable sources retry after 30 seconds. Streams disconnect outside the viewport or in a hidden tab, abort pending work on cleanup, and reconnect before token expiry. Cards retain their links into the full camera viewer. Section and source copy now describe live playback. Source review only; no browser, build, typecheck or automated tests run for this feature. Not deployed.

## Latest update: direct 3D and larger mobile interaction area

The hero now preloads `/models/menara-ringin-contong-ready.glb` and imports its renderer with the initial client module. The PNG fallback and canvas fade/loading presentation are removed. `scripts/prepare-landmark.mjs` uses the installed Three.js tools to bake the green drum correction, framing and 334 source meshes into 14 indexed meshes offline. The ready asset is 527,424 bytes versus 745,196 bytes originally, preserving all 8,224 triangles. The original asset stays intact. Mobile artboard ratio is .92 with a 360px minimum height and no side inset on the interaction canvas. Mobile rendering caps DPR at 1.5; autoplay retains damping and pauses with reduced motion.

The existing uncommitted analytics/privacy changes remove the custom location Dialog entirely: `VisitorAnalytics` returns null and `PrivacyButton` links to the privacy page. Browser-native permission handling remains. These changes must accompany any future publication for the popup removal to reach production.

Focused checks for the reported issues: the generated GLB parsed with 14 meshes, 8,224 triangles and normalized dimensions 1.72 x 4 x 1.72. Chrome DevTools MCP on the existing Chrome session confirmed local model status ready, one canvas, no PNG fallback or custom consent popup. At an emulated 390px viewport the interaction area measured 343 x 321px, with no horizontal overflow. A 90-frame sample submitted 14 model draws per frame (median interval 6.1ms, p95 6.2ms); this is desktop Chrome mobile emulation, not a physical-phone benchmark. No console errors were found; Next emitted an unrelated unused not-found CSS preload warning. No build, typecheck, lint or broad tests ran. No deployment performed.

Final loading check after sharing the model byte promise across React remounts: a reload reached ready with one model resource request (preload initiator, 79ms in this local sample), no poster and no custom popup. The final code was compiled and exercised by the local Next development server; there was no production build or deployment.

Guides read this session: threejs-performance, threejs-asset-pipeline, responsive, vercel-react-best-practices, and the installed Next.js lazy-loading and server/client component guides. Historical notes below describe the earlier implementation and are superseded by this update.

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

## Manifesto card update — 5 November 2026

The owner reported that the logo crowded the “Ijo Abang. Dekat di hati.” section on mobile. Removed that section's logo and oversized Jbg lettering. The replacement is one editorial card: story and exploration link on the left, a tinted catalog panel on the right. On mobile the story precedes the panel; the camera total sits beside the two supporting statistics. Counts still come from the catalog. Header and footer branding are retained.

Component research was limited to relevant card patterns, not all 32 sources:

| Reference | Decision |
| --- | --- |
| [Magic UI Bento Grid](https://magicui.design/docs/components/bento-grid), [free collection MIT license](https://github.com/magicuidesign/magicui/blob/main/LICENSE.md) | Selected as layout inspiration for the asymmetric story/statistics hierarchy. Original local markup and CSS; no copied component source or demo media. The free documentation/source is public; Pro templates are separate. No Magic UI installation, provider or client package is needed. |
| [shadcn Card](https://ui.shadcn.com/docs/components/base/card) | Public composition documentation reviewed. A standard header/body/footer card offered less hierarchy for this particular section; not installed or copied. |
| [Aceternity Glowing Effect](https://ui.aceternity.com/components/glowing-effect) | Public effect documentation reviewed, but pointer-driven glow would add decoration without resolving mobile density. Not installed or copied; no license claim is made for this unused source. |

`HomeManifestoCard` is a small client wrapper around server-rendered content. It uses IntersectionObserver and WAAPI for a once-only 600 ms transform/opacity entrance with 60 ms stagger and the existing ease-out token. Each group observes its own visibility so the mobile statistics animate when reached. Content remains visible without JavaScript. Reduced motion skips entrances and cancels running animations; observers, preference listeners and animations are cleaned up. Hover arrow feedback lasts 180 ms and is restricted to fine pointers. No dependency was added.

Changed files: `app/page.tsx`, `app/home.css`, `app/theme.css`, and `components/home-manifesto-card.tsx`. Removed obsolete manifesto theme rules so the replacement uses shared surface/green tokens in both themes.

Focused Chrome DevTools DOM measurements for the reported mobile crowding: 320 px and 390 px mobile layouts had no elements outside the viewport and zero logo elements in the section. At 320 px the heading preceded the copy and the story preceded the statistics. At 1440 px the story and statistics occupied two non-overlapping columns, with no section overflow. A temporary dark-theme DOM check confirmed distinct dark card/panel surfaces and green text, then restored the original light theme. No screenshots or visual inspection, production build, lint, typecheck or test suite were run. No push or deployment was performed.

## Perapian penempatan hero homepage

- Permintaan pengguna: petunjuk klik/geser, identitas Ringin Contong, jumlah kamera/tanpa akun, dan Buka kamera belum rapi pada desktop/mobile.
- HomeLandmarkModel kini memiliki artboard dan figcaption dalam alur dokumen. Ornamen server diteruskan sebagai children ke artboard; petunjuk/reset berada setelah area model, tanpa absolute bottom atau kompensasi108/120/164px. Tidak mengubah engine/interaksi 3D maupun font homepage.
- Caption memakai grid identitas + aksi pada desktop; pada layar480px ke bawah tombol48px memenuhi baris tersendiri. Petunjuk/reset dua kolom, menjadi satu kolom di bawah360px. Hero-proof memakai dua kolom sejajar, gap16/24px dan teks boleh membungkus. Area footer petunjuk dicadangkan agar posisi identitas tidak meloncat besar saat model siap.
- Pemeriksaan khusus keluhan via Chrome DevTools MCP, DOM/geometri saja tanpa screenshot/snapshot/CUA:390x844 model ready, artboardbottom942, toolsy944-bottom1052, captiony1054; tombolw343,h48 pada baris setelah identitas. Kedua info layanan y454,w164 dan tidak ada overflow halaman.320x667 artboardbottom1026, toolsy1036-bottom1180, captiony1190; reset44px, CTAw282,h48, info layanan sejajary531 dan tanpa overflow internal/halaman. Desktop viewport aktual1920x1200: artboardbottom798, petunjuky798,h109, caption setelah petunjuk; identitas dan CTA sejajar y919/920, CTA48px; info layanan sejajary767, tanpa overflow. Model ready dan alat bantu memakai position relative.
- git diff --check bersih (peringatan normalLF/CRLF). Tanpa build/lint/typecheck/full suite. Perubahan lokal saja; belum push/deploy. File: components/home-landmark.tsx, components/home-landmark-model.tsx, app/home.css.

## Revisi komposisi desktop dan tautan mobile

- Pengguna masih menilai desktop belum rapi dan tautan Kenali sudut kotamu mengganggu pada mobile. Tautan disembunyikan lewat CSS pada lebar760px ke bawah; tujuan Pilihan kamera tetap tersedia melalui navigasi homepage.
- Hero memakai dua kolom seimbang dengan lebar maksimum1440px, gap32-72px. Teks, CTA utama, dan dua fakta layanan terkumpul pada kolom kiri. Kolom kanan menjadi satu panel berbingkai: header Ringin Contong/lokasi + Buka kamera; model dibatasi tinggi320-430px; petunjuk/reset pada footer berseparator. Label IKON KOTA dihapus agar tidak mengulang identitas. Petunjuk kedua dipadatkan. Font/palet dan engine3D dipertahankan.
- Pada761-1100px header panel menyusun identitas dan CTA dua baris; mobile satu kolom hero, tombol kamera memenuhi lebar panel, petunjuk/reset menjadi satu kolom di bawah360px. Ornamen model dibatasi overflow:clip di artboard agar orbit berputar tidak keluar panel.
- Referensi komponen hanya inspirasi struktur, bukan kode/library disalin: Mantine Hero with image on right https://ui.mantine.dev/category/hero/ ; Tailark split hero source https://raw.githubusercontent.com/tailark/blocks/8139698115c1341bfd2e3e286c04bb4d8146f472/registry/bases/base/dusk/blocks/hero-section/seven/hero-section.tsx ; Float UI hero image/video https://floatui.com/demo . Dokumentasi/source dibaca, bukan pengamatan visual demo. Pilih pola split Mantine/Tailark karena mempertahankan konteks dan CTA dekat teks; Float hero video tidak dipakai karena hero sudah memakai model interaktif. URL halaman kategori Tailark lama404, source resmi masih terbaca. Tanpa dependensi baru atau penyalinan asset/demo.
- Chrome DevTools DOM/geometri terkait keluhan: desktop aktual1440x900 panel600x622, header550x90, artboard550x430, footer toolsy583 setelah artboardbottom576, CTA header48px; tanpa overflow halaman. Mobile320x667: tautan tersembunyi, header248x154, model248x300, tools248x136 dan urutan vertikal jelas. Sebelum clip orbit keluar artboard; sesudah clip, pada viewport aktual427x952 panel tidak overflow, header334x154, model334x363, tools334x80; tanpa overflow halaman. Pembacaan sesaat ketika emulasi/reload terjadi dapat menangkap CSS lama/belum terpasang; satu reload memulihkan stylesheet, data sesudahnya dipakai. Ukuran tablet1024 yang diminta emulator tidak bertahan sehingga tidak diklaim diverifikasi.
- Tanpa screenshot/penilaian visual menyeluruh/build/lint/typecheck/full suite. git diff --check bersih. Perubahan lokal saja, belum push/deploy. File: app/home.css, components/home-landmark.tsx, components/home-landmark-model.tsx.

## Komposisi hero tanpa shape panel

- Pengguna meminta menghilangkan shape sambil merapikan tulisan. Bingkai, radius, latar panel Ringin Contong serta garis pemisah header/footer dihapus; konten berada langsung pada latar homepage. Tombol tetap berbentuk kontrol untuk kejelasan interaksi.
- Padding panel dilepas agar identitas, model, petunjuk dan reset memakai sumbu kiri/kanan yang sama. Gap header16/24px, leading lokasi1.6 dan tracking judul identitas diperhalus. Grid responsif serta penyembunyian Kenali sudut kotamu di mobile dipertahankan. Font homepage tidak diganti.
- Perubahan CSS lokal saja; tidak menjalankan browser/screenshot/build/lint/typecheck/tes rutin karena tidak ada error baru. Belum push/deploy.

## Identitas model dan penghapusan CTA duplikat

- Tombol Buka kamera di area Ringin Contong dihapus sesuai permintaan karena hero sudah memiliki dua aksi utama. Import Link/Camera/ArrowUpRight yang tidak terpakai dibersihkan.
- Identitas Ringin Contong dan Jombang, Jawa Timur dipindah dari header atas menjadi caption terpusat tepat di bawah model, diikuti petunjuk/reset. Caption masuk ke figcaption model sebagai prop ReactNode; susunan semantik dan alur dokumen dipertahankan. Petunjuk dibatasi520px dan sejajar pada sumbu model; tanpa shape panel, font tetap.
- Pemeriksaan source saja; tidak menjalankan browser/screenshot/build/lint/typecheck/tes rutin karena tidak ada error baru. Perubahan masih lokal, belum push/deploy.

## Hero minimal: kurangi teks setelah screenshot pengguna

- Screenshot pengguna memperlihatkan teks padat pada hero desktop. Dua fakta layanan dengan ikon/subjudul diganti satu catatan14px: jumlah kamera publik dan Tanpa akun. Deskripsi utama dipadatkan. Tautan Kenali sudut kotamu dihapus seluruhnya bersama dua slogan dekoratif bawah hero.
- Footer model kini satu baris: Ringin Contong14px dan ikon bantuan/reset44px. Lokasi Jombang, Jawa Timur serta petunjuk inline/teks tombol reset dihapus dari tampilan awal. Instruksi tetap tersedia lewat details bantuan, fokus keyboard, Escape menutup dan kembali ke summary; reset tetap memiliki aria-label/title. Popover bantuan dipusatkan terhadap footer dengan lebar terbatas agar muat pada HP.
- Tanpa mengganti font homepage, menambah paket, atau mengubah engine3D. Saat pemeriksaan ditemukan error Camera is not defined karena import ikon masih dipakai pada bagian homepage lain; import dikembalikan dan HTTP200 terkonfirmasi.
- Chrome DevTools pembacaan terarah: desktop1440x900 catatan layanan22.4px tinggi (satu baris), footer64px, tanpa overflow horizontal; bantuan280px berada dalam viewport, Escape menutup dan mengembalikan fokus. Mobile320x667 catatan22.4px dan footer64px, dua CTA utama tetap tersedia, tanpa overflow halaman; popup bantuan muat dalam layar. Tanpa screenshot baru/build/lint/typecheck/full suite. git diff --check bersih. Perubahan tetap lokal, belum push/deploy.
- File: app/page.tsx, app/home.css, components/home-landmark.tsx, components/home-landmark-model.tsx.

## Putaran otomatis halus dan publikasi homepage

- Pengguna menyetujui hero minimal, meminta putaran Ringin Contong pelan/smooth tanpa kehilangan fungsi, kemudian push/deploy.
- Skill threejs-animation dan animate dibaca. Scene sudah mempunyai putaran otomatis180detik; kini120detik per putaran agar lebih terlihat sambil tetap pelan. Kecepatan berbasis delta frame dengan ramp eksponensial0.8detik, jeda interaksi1800ms. Preferensi reduced-motion tetap memakai putaran600detik seperti sebelumnya. Drag/rotate/pan, keyboard, tombol bantuan/reset, jeda offscreen/tab tersembunyi dan cleanup dipertahankan; tidak membuat render loop atau dependensi baru.
- Tidak menjalankan browser/tes/build/lint/typecheck lokal tambahan karena tidak ada error baru; fungsi dipertahankan melalui perubahan terarah pada perhitungan kecepatan dan konstanta jeda. Build rilis dijalankan Vercel setelah push. Hasil deployment dilaporkan setelah status tersedia.
