# Third-party notices

- shadcn/ui component source: MIT; notice in `components/ui/LICENSE.md`.
- Radix UI (`radix-ui` 1.8.1): MIT, Copyright (c) 2022 WorkOS; the installed package notice is preserved in `licenses/Radix-LICENSE.txt`. Explorer Select, Tooltip, DropdownMenu and Collapsible use these primitives with local wrappers.
- Motion (`motion` 14.9.0): MIT, Copyright (c) 2024 Motion B.V.; the installed package notice is preserved in `licenses/Motion-LICENSE.md`. Used for programmatic detail entrance, gesture-settling animations and homepage city-view transitions. The mobile panel uses pointer capture and direct transforms; it adds no gesture package. Homepage component research and inspiration are recorded in `docs/homepage-design.md`; no external UI collection source was copied.
- Plus Jakarta Sans variable font: SIL Open Font License 1.1, Copyright 2020 The Plus Jakarta Sans Project Authors (Tokotype). The original variable TTF from [Google Fonts](https://github.com/google/fonts/tree/main/ofl/plusjakartasans) is stored unchanged in `app/fonts/plus-jakarta-sans.ttf`; the complete notice is preserved in `licenses/Plus-Jakarta-Sans-OFL.txt`. Applied to mobile explorer surfaces through `next/font/local`, without a browser request to Google Fonts.
- Leaflet: BSD-2-Clause; `node_modules/leaflet/LICENSE` and https://github.com/Leaflet/Leaflet/blob/main/LICENSE.
- Leaflet.markercluster: MIT; `node_modules/leaflet.markercluster/MIT-LICENCE.txt` and https://github.com/Leaflet/Leaflet.markercluster/blob/master/MIT-LICENCE.txt.
- Lucide icons: ISC; https://github.com/lucide-icons/lucide/blob/main/LICENSE.
- Supabase JavaScript client (`@supabase/supabase-js` 2.118.0) and SSR helpers (`@supabase/ssr` 0.12.7): MIT; original license notices remain in their installed package distributions. Used for admin authentication, server-side analytics data access and private realtime notifications.
- OpenStreetMap data/tiles: map attribution is visible; https://www.openstreetmap.org/copyright and https://operations.osmfoundation.org/policies/tiles/.
- CCTV audit media and catalog: public sources operated by Dinas Kominfo Kabupaten Jombang, https://cctv.jombangkab.go.id/v1/ and https://cctv.jombangkab.go.id/v2/. Snapshot labels preserve the audit date and distinguish historical pictures from live streams. The application is an independent viewer.

Package licenses remain in their respective distributions. No premium UI components or third-party demo photography is bundled.

- Visitor statistics and admin insights use the existing MIT-licensed Motion package for snapshot crossfades, chart selection and activity transitions. The visitor UI is original project code, reusing existing icons and theme tokens. No additional UI or chart dependency was installed.

- Admin login uses the existing MIT-licensed Motion package through `motion/react`, plus the existing BrandLogo, ThemeToggle and owner-supplied Ringin Contong photograph. shadcn login blocks, Aceternity Signup Form and daisyUI Hero with form were researched as design references; no external form source or premium asset was copied and no UI kit was installed. Source and license comparisons are recorded in `docs/admin-login-design.md`.

- Homepage landmark photograph: [Ringin Contong Jombang.jpg](https://commons.wikimedia.org/wiki/File:Ringin_Contong_Jombang.jpg), Government of Jombang, 2022, marked PD Indonesian Government by Wikimedia Commons. Downloaded from the original public file, displayed with visible credit, and labeled documentation. This is not CCTV footage.
- MotionSites public previews informed the original homepage composition. No paid template source, prompt library or demo media is redistributed. See `DESIGN_NOTES.md` for inspected references. That homepage revision added no animation library; the subsequent desktop explorer uses Motion as listed above.

- Homepage aerial video: owner-provided `Ayam_Afco_video_no_watermark.mp4`; optimized web video and extracted poster in `public/media`. It is documentation, not a live CCTV feed. The free MotionSites cursor-tracking lesson informed interaction design; no demo video, external font or premium source is bundled.
- Active homepage landmark illustration: owner-provided `Menara Ringin Contong Bergaya Vektor.png`, copied unchanged to `public/artwork/ringin-contong.png`. The illustration is labeled as such and is not CCTV footage.
