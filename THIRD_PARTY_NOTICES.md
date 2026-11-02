# Third-party notices

- shadcn/ui component source: MIT; notice in `components/ui/LICENSE.md`.
- Radix UI (`radix-ui` 1.8.1): MIT, Copyright (c) 2022 WorkOS; the installed package notice is preserved in `licenses/Radix-LICENSE.txt`. Explorer Select, Tooltip, DropdownMenu and Collapsible use these primitives with local wrappers.
- Motion (`motion` 14.9.0): MIT, Copyright (c) 2024 Motion B.V.; the installed package notice is preserved in `licenses/Motion-LICENSE.md`. Used for programmatic detail entrance and gesture-settling animations. The mobile panel uses pointer capture and direct transforms; it adds no gesture package.
- Plus Jakarta Sans variable font: SIL Open Font License 1.1, Copyright 2020 The Plus Jakarta Sans Project Authors (Tokotype). The original variable TTF from [Google Fonts](https://github.com/google/fonts/tree/main/ofl/plusjakartasans) is stored unchanged in `app/fonts/plus-jakarta-sans.ttf`; the complete notice is preserved in `licenses/Plus-Jakarta-Sans-OFL.txt`. Applied to mobile explorer surfaces through `next/font/local`, without a browser request to Google Fonts.
- Leaflet: BSD-2-Clause; `node_modules/leaflet/LICENSE` and https://github.com/Leaflet/Leaflet/blob/main/LICENSE.
- Leaflet.markercluster: MIT; `node_modules/leaflet.markercluster/MIT-LICENCE.txt` and https://github.com/Leaflet/Leaflet.markercluster/blob/master/MIT-LICENCE.txt.
- Lucide icons: ISC; https://github.com/lucide-icons/lucide/blob/main/LICENSE.
- OpenStreetMap data/tiles: map attribution is visible; https://www.openstreetmap.org/copyright and https://operations.osmfoundation.org/policies/tiles/.
- CCTV audit media and catalog: public sources operated by Dinas Kominfo Kabupaten Jombang, https://cctv.jombangkab.go.id/v1/ and https://cctv.jombangkab.go.id/v2/. Snapshot labels preserve the audit date and distinguish historical pictures from live streams. The application is an independent viewer.

Package licenses remain in their respective distributions. No premium UI components or third-party demo photography is bundled.

- Homepage landmark photograph: [Ringin Contong Jombang.jpg](https://commons.wikimedia.org/wiki/File:Ringin_Contong_Jombang.jpg), Government of Jombang, 2022, marked PD Indonesian Government by Wikimedia Commons. Downloaded from the original public file, displayed with visible credit, and labeled documentation. This is not CCTV footage.
- MotionSites public previews informed the original homepage composition. No paid template source, prompt library or demo media is redistributed. See `DESIGN_NOTES.md` for inspected references. That homepage revision added no animation library; the subsequent desktop explorer uses Motion as listed above.

- Homepage aerial video: owner-provided `Ayam_Afco_video_no_watermark.mp4`; optimized web video and extracted poster in `public/media`. It is documentation, not a live CCTV feed. The free MotionSites cursor-tracking lesson informed interaction design; no demo video, external font or premium source is bundled.
- Active homepage landmark illustration: owner-provided `Menara Ringin Contong Bergaya Vektor.png`, copied unchanged to `public/artwork/ringin-contong.png`. The illustration is labeled as such and is not CCTV footage.
