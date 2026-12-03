# GeoNode — Design System Spec

Team Spatial · DICT AI Innovation Challenge 2026 · AIC-R4B-019 · Prepared 1 December 2026

## 1. Intent and principles

GeoNode is a map-based monitoring platform for DENR-PENRO Marinduque: change detection, priority site ranking, conversational map querying and auto-generated monitoring briefs, with a human reviewer always in the loop. The interface exists to make the island legible at a glance and to make every AI output inspectable.

The visual philosophy is **Apple’s simplicity plus Google’s expressive animation**: Apple supplies restraint, hierarchy through type and space, and a calm neutral surface; Google supplies purposeful, expressive motion that explains what changed and where to look.

**Principles**

1. **The map is the product.** It bleeds to every edge at full height and stays mounted for the entire session. Nothing replaces it; everything floats over it.
2. **Canvas, not containers.** No cards, no borders. Content sits directly on the canvas and is grouped by proximity, alignment, tone and type scale.
3. **Restrained colour, abundant motion and data.** One neutral family and one signal accent carry the brand; energy comes from data visuals and animation, not from decoration.
4. **Motion explains.** Every animation communicates cause, continuity or state. Nothing moves just to move.
5. **Provenance is visible.** Data freshness, AI confidence and review status are always one glance away.
6. **Accessible by construction.** WCAG 2.2 AA is a build constraint, not a final pass. Border-less design makes this harder, so Section 12 is binding.

### Reading the brief

The direction words pull in different directions, so each is resolved into a concrete rule.

| Brief word | Decision |
|---|---|
| Minimal | Few elements on screen at once; progressive disclosure; max 3 floating instruments visible by default |
| Professional / Corporate | Neutral graphite palette, sober copy, factual units, no playful illustration |
| Modern / Next-gen | Variable fonts, glass surfaces used sparingly, spring physics, fluid camera moves |
| Premium | Tight spacing system, optical alignment, no default-looking controls, consistent easing everywhere |
| Monotonous | Interpreted as tonal restraint: one hue family, one accent, one type family, one easing language. Consistency over variety |
| Consistent | Every value comes from a token; no one-off colours, sizes or durations |
| High-octane | Fast, snappy response (under 160 ms feedback), data-dense visuals, cinematic camera moves |
| Visual-heavy | Rings, lines, heat layers, before/after swipes and imagery lead; text supports |

## 2. Layout: canvas-first

### 2.1 Layer stack

| Layer | Role | Contents |
|---|---|---|
| L0 | Canvas | Full-height map, 100dvh, edge to edge, never scrolls |
| L1 | Veils | Gradient scrims (top, bottom, side) that guarantee text contrast over imagery |
| L2 | Instruments | Floating HUD elements: overview rings, layer controls, timeline, search |
| L3 | Sheets | Docked inspector, bottom sheet on small screens |
| L4 | Overlays | Command palette, dialogs, toasts, tooltips |

### 2.2 Screen regions (desktop ≥ 1280 px)

```
+--------------------------------------------------------------+
| brand · region        [ ask the map… ⌘K ]        status · you |  Top bar 56px, no fill, top veil
|                                                              |
| layers                                         +------------+ |
| rail                                           | Inspector  | |  Right sheet 400px (320–480)
| 64px                                           |  site /    | |  tonal fill, no border
|                                                | brief /    | |
|  ◯ ◯ ◯  overview rings (bottom-left HUD)       |  chat      | |
|                                                +------------+ |
|  ▁▂▅▇ time scrubber · change timeline (bottom, 96px)         |
+--------------------------------------------------------------+
```

- **Top bar:** transparent over a top veil. Brand mark, region context, command/search field (the entry point to conversational querying), data-freshness indicator, user menu.
- **Layer rail (left):** 64 px collapsed icons, expands to 240 px on hover or focus with labels. Basemap (Satellite, Dark, Light), data layers (HLS change, GEDI canopy, ASTER terrain, priority sites, field reports), opacity sliders.
- **Instruments (bottom-left):** the overview strip of ring dials. This is the only persistent analytics element.
- **Inspector (right):** a single docked sheet with tabs for Site, Brief, Chat. It opens when a feature is selected or a query runs and closes with Esc.
- **Timeline (bottom):** scrubber that drives raster layers plus a compact change-over-time line.

### 2.3 Responsive behaviour

| Breakpoint | Behaviour |
|---|---|
| ≥ 1280 | Full layout above |
| 768–1279 | Rail stays collapsed; inspector narrows to 340 px; overview rings reduce to 2 |
| < 768 | Rail becomes a bottom toolbar; inspector becomes a bottom sheet with three detents (peek 96 px, half 50 %, full 92 %); timeline folds into the sheet; safe-area insets respected |

When a feature is selected, the camera re-centres using **map padding** equal to the visible inspector size, so the selected site is never hidden behind a sheet.

### 2.4 Spacing and grid

Base unit 4 px. Scale: 0, 4, 8, 12, 16, 24, 32, 48, 64, 96. Screen margin 24 px (16 px on mobile). Inspector internal padding 24 px; vertical rhythm between groups 32 px, between related items 12 px. Use a 12-column grid only inside the inspector and brief views; the map layout is anchored to edges, not columns.

### 2.5 Separation without borders or cards

No `border`, no outlined containers, no card components. Group and separate using, in this order of preference:

1. Whitespace and alignment
2. Type scale and weight
3. Tonal shift (one surface step lighter or darker)
4. Gradient fades at edges of sheets
5. A shadow only on floating glass (it signals elevation, not an outline)

Charts may use hairline axes and tick marks because they are data marks, not UI chrome. The only outlines allowed in the UI are focus rings.

## 3. Colour

Dark-first (best for imagery and for long monitoring sessions), with a full light theme. Values are starting tokens; verify final contrast with a checker once the basemap is applied.

### 3.1 Dark theme (default)

| Token | Value | Use |
|---|---|---|
| bg-canvas | #0B0D0E | App background, under map |
| surface-1 | #121617 | Sheets, docked panels |
| surface-2 | #1A1F21 | Raised controls, hovered rows |
| surface-3 | #232A2D | Pressed, selected |
| glass | rgba(14,17,18,0.64) | Floating instruments (with blur) |
| text-primary | #F2F5F4 | Headings, values (≈ 17:1 on canvas) |
| text-secondary | #A9B3B0 | Body, labels (≈ 9:1) |
| text-tertiary | #7C8784 | Hints, units (≈ 5:1) |
| accent | #4FD1E8 | Signal colour: selection, focus, primary action (≈ 10:1) |
| accent-dim | #4FD1E8 at 16 % | Selected wash, ring track highlight |
| on-accent | #04181C | Text on accent fills |

### 3.2 Light theme

| Token | Value |
|---|---|
| bg-canvas | #F5F7F6 |
| surface-1 | #FFFFFF |
| surface-2 | #EDF1F0 |
| surface-3 | #E1E7E6 |
| glass | rgba(255,255,255,0.72) |
| text-primary | #0E1415 |
| text-secondary | #44504F |
| text-tertiary | #66726F |
| accent | #007C93 |
| on-accent | #FFFFFF |

### 3.3 Data and semantic colours

The accent is cyan so it never collides with vegetation green on the map.

| Token | Dark | Meaning |
|---|---|---|
| data-loss | #FF6B57 | Canopy or cover loss, critical |
| data-warn | #FFB84D | Warning, stale data |
| data-gain | #5BD68A | Regrowth, healthy |
| data-stable | #8A96A3 | No significant change |
| data-info | accent | Informational |

**Priority ramp (sequential, 5 steps):** #2B3A55, #3B6F9E, #3FA7A3, #8CD17D, #F4E86B. Lightness increases monotonically so rank stays readable even without hue perception.

**Diverging change ramp:** data-loss ← #3A4248 (no change) → data-gain. Because red/green is unreliable for colour-vision deficiency, ship a **CVD-safe alternative** (orange #F28E2B ← neutral → blue #4E9BFF) behind a Settings toggle, and always pair colour with an icon or label (▼ loss, ▲ gain).

### 3.4 Colour rules

- Accent covers at most ~5 % of any screen.
- Never encode meaning in colour alone.
- Over imagery, text always sits on a veil or glass, never directly on satellite pixels.
- Dim the basemap (a CSS filter on the basemap pane only, about 30–40 % desaturation, see Section 6.1) so analysis layers carry the colour.

## 4. Typography

One family, two roles. These are recommendations; substitute freely as long as the scale holds.

- **UI and display:** Manrope (variable, geometric, modern). Weights 300, 400, 500, 600.
- **Data and coordinates:** JetBrains Mono for coordinates, IDs, timestamps and any tabular numeric readout, so digits never jitter while values animate.
- Self-host both with `font-display: swap`. Never rely on a fallback for layout: set `size-adjust` or accept a small shift.

| Style | Size / line | Weight | Use |
|---|---|---|---|
| Metric XL | 56 / 56 | 300 | Hero ring value |
| Display | 40 / 44 | 500 | Brief title |
| H1 | 28 / 36 | 600 | Inspector title |
| H2 | 20 / 28 | 600 | Section |
| H3 | 16 / 24 | 600 | Group label |
| Body | 15 / 24 | 400 | Default text |
| Small | 13 / 20 | 400 | Secondary |
| Label | 11 / 16, uppercase, +0.08em | 500 | Overlines, units |
| Mono | 13 / 20 | 400 | Coordinates, IDs |

Rules: use rem so text scales; keep body at 15 px or larger and form inputs at 16 px to prevent mobile zoom; maximum measure 68 characters in the brief view; hierarchy comes from weight and size steps of at least one scale level.

## 5. Shape, depth and surfaces

| Token | Value |
|---|---|
| radius-control | 10 px (buttons, inputs) |
| radius-surface | 20 px (glass instruments, bottom sheet top corners) |
| radius-pill | 999 px (chips, toggles) |
| size-touch | 44 × 44 px minimum for primary touch targets |
| size-icon | 20 px default (16 compact, 24 large) |

**Glass spec (floating instruments only):** background `glass` token, `backdrop-filter: blur(24px) saturate(140%)`, shadow `0 8px 32px rgba(0,0,0,0.35)`, no border. Limit to three simultaneous blurred surfaces for performance. Provide a solid `surface-2` fallback when `backdrop-filter` is unsupported or when the user prefers reduced transparency.

**Sheets:** solid `surface-1`, full height, a 24 px gradient fade on the edge facing the map instead of a border.

## 6. The map canvas

- **Engine:** Leaflet 1.9.x through react-leaflet (the v5 line targets React 19). Raster tiles plus SVG and canvas overlays, no WebGL: light, stable and keyless. The trade-off is no pitch, rotation or 3D terrain, so this spec uses none; fluidity comes from `flyTo`, fractional zoom, and CSS or Motion transitions on overlays.
- **Map options:** `zoomControl: false` (zoom buttons come from coss ui), `zoomSnap: 0.25`, `zoomDelta: 0.5`, `wheelPxPerZoomLevel: 90`, `preferCanvas: true`, `minZoom: 9`, `maxZoom: 18`, and `maxBounds` set to Marinduque plus a margin with `maxBoundsViscosity: 0.8`.
- **Panes:** `basemap` (z-index 200), `analysis` for rasters (250), the default overlay pane for vectors (400), `labels` (450), markers (600). Filters and opacity rules are applied per pane.

### 6.1 Basemaps: three keyless layers

| Layer | Service (no key) | Native max zoom | Attribution text |
|---|---|---|---|
| Satellite | Esri World Imagery | 17 (confirm over Marinduque) | Tiles © Esri — Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community |
| Dark | Esri World Dark Gray Canvas (Base) | 16 | Tiles © Esri — HERE, DeLorme, MapmyIndia, © OpenStreetMap contributors |
| Light | Esri World Light Gray Canvas (Base) | 16 | Tiles © Esri — Esri, DeLorme, NAVTEQ |

```ts
const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services';

export const BASEMAPS = {
  satellite: {
    url: `${ESRI}/World_Imagery/MapServer/tile/{z}/{y}/{x}`,
    maxNativeZoom: 17,
    attribution: 'Tiles © Esri — Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community',
  },
  dark: {
    url: `${ESRI}/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}`,
    maxNativeZoom: 16,
    attribution: 'Tiles © Esri — HERE, DeLorme, MapmyIndia, © OpenStreetMap contributors',
  },
  light: {
    url: `${ESRI}/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}`,
    maxNativeZoom: 16,
    attribution: 'Tiles © Esri — Esri, DeLorme, NAVTEQ',
  },
} as const;
// Add each with pane: 'basemap' and maxZoom: 18 so the gray canvases overzoom instead of going blank.
```

Note the tile order is `{z}/{y}/{x}` for Esri, not `{z}/{x}/{y}`.

- **Why not CARTO:** Positron and Dark Matter are the usual keyless picks, but CARTO’s current documentation says they need a free API key outside its own platform, so they are excluded. Esri serves all three layers from one host, which also keeps attribution and caching simple.
- **Terms:** these are Esri’s public tile endpoints. They work without a key but stay under Esri’s terms, so review them before any deployment beyond the challenge demo. Fallback for the Light layer: OpenStreetMap standard tiles (keyless, but its tile usage policy rules out heavy use).
- **Overzoom:** the gray canvases stop at zoom 16 natively. Imagery can return ‘not yet available’ tiles at deep zooms, so set its `maxNativeZoom` to the deepest level that shows real imagery across the whole island.
- **Labels:** the gray canvases and imagery carry no place names. Offer an optional Labels toggle using Esri’s matching reference layers (`Canvas/World_Dark_Gray_Reference`, `Canvas/World_Light_Gray_Reference`, and `Reference/World_Boundaries_and_Places` for satellite) in the `labels` pane; confirm the exact names in Esri’s service catalogue.
- **Switching:** one basemap at a time. Add the incoming layer at opacity 0, transition both opacities over 400 ms with a CSS transition on the layer container, then remove the outgoing layer.
- **Default pairing:** the UI theme picks the default basemap (dark theme → Dark, light theme → Light). Satellite is always an explicit choice. The choice is remembered per user.
- **Dimming:** apply a CSS filter to the `basemap` pane only, so analysis layers stay at full strength: Dark `saturate(0.7) brightness(0.9)`, Satellite `saturate(0.65) brightness(0.85)`, Light `saturate(0.8)`. Test panning on a mid-range phone; if it stutters, drop the filter and use a semi-transparent veil layer instead.

### 6.2 Overlays and interaction

- **Initial view:** `fitBounds` to Marinduque, then `flyToBounds` with a 1.4 s duration (Leaflet takes seconds); no pitch.
- **Layers:** HLS change-detection raster as a tile layer or per-date image overlay in the `analysis` pane (opacity slider 0–100 %), GEDI footprints and canopy height as canvas-rendered circle markers, DEM hillshade as pre-rendered raster tiles prepared from the ASTER DEM, priority sites, field photo and report pins. All overlays are georeferenced rasters or GeoJSON prepared by the backend.
- **Priority marker:** `L.divIcon` with HTML or SVG so CSS and Motion drive it: 12 px dot with a 24 px halo; the selected state morphs (CSS transition) into a 40 px ring holding the rank number. Clusters use Leaflet.markercluster with a custom icon in the same style and its split and merge animation on.
- **Selection:** the camera eases to the feature with `flyTo` to an offset target (centre shifted by half the sheet width) or `fitBounds` with `paddingBottomRight` equal to the sheet size; the inspector slides in as the flight ends. The feature gets a raised halo class and neighbours dim to 60 % through a class on the marker pane.
- **Compare mode:** before and after images as two layers in the `analysis` pane, the upper one clipped with CSS `clip-path` driven by a native range input as the curtain handle, which gives arrow-key operation for free.
- **Timeline:** scrubbing crossfades two stacked raster layers by swapping opacity; releasing snaps to the nearest acquisition.
- **Attribution:** Leaflet’s attribution control, restyled small on a glass chip so it stays legible, placed in the bottom corner clear of the timeline, always showing the active basemap’s text plus data credits.
- **Performance:** raster tiles only, `preferCanvas` for GEDI points, cluster beyond about 300 visible markers, pre-tile hillshade and change rasters, a filter on one pane at most.
- **Out of scope with Leaflet:** pitch, rotation, 3D terrain and vector tiles. If they become requirements, MapLibre GL JS is the migration path; every token and component in this spec is engine-independent.

## 7. Data visualisation

Principles: direct labelling over legends, no gridlines, one accent per chart, numbers always in tabular figures, charts sit on the canvas with no frame.

### 7.1 Ring dials

| Property | Spec |
|---|---|
| Sizes | S 56, M 96, L 160, XL 240 px |
| Stroke | 8 % of diameter, min 6 px, round caps |
| Track | text-primary at 8 % |
| Arc | Starts at 12 o’clock, clockwise; subtle gradient along arc from accent to a 70 %-lightness tint |
| Centre | Value in Metric style with unit in Label style; caption beneath |
| Delta | Small chip with ▲ or ▼ plus value and period |
| Concentric | Up to 3 rings, 6 px gap, for composite metrics |
| Threshold | Small tick on the track at the alert level |
| Intro | Arc sweeps from 0 with the fluid spring, 900 ms, values count up |
| Update | Arc and number tween together over 600 ms |
| Hover or focus | Arc thickens by 2 px, other rings dim to 40 % |
| Accessibility | `role=img`, label such as ‘Forest cover 82 percent, down 1.4 points since last month’, plus a data table alternative |

Suggested rings (examples): forest cover change, mean canopy height, priority sites needing review, AI confidence, review completion.

### 7.2 Line graphs

- 2 px stroke, monotone cubic curve (never an overshooting spline, which would misrepresent data).
- Area under the line: accent gradient from 22 % to 0 %.
- No gridlines. Maximum three y ticks and sparse x ticks in text-tertiary.
- Scrubbing: 1 px crosshair at accent 40 %, 10 px dot with a 4 px halo, glass tooltip. Left and right arrow keys move the scrub point; Home and End jump to ends.
- Live end point: breathing dot (see Motion), capped at three cycles then static.
- Comparison series: 1.5 px dashed line (4 4) in text-secondary.
- Event annotations: small pins on the x axis for detected change events or field reports; click selects the matching map feature.
- **Honest gaps:** satellite series have cloud-masked dates. Render them as line breaks with a faint dotted bridge and a ‘no clear observation’ tooltip. Never interpolate silently.
- Range change morphs the path by resampling to equal point counts and interpolating.

### 7.3 Other visuals

- **Sparklines** in ranking rows, drawn in on hover.
- **Rank bars:** slim 4 px bars in the priority ramp.
- **Heat strip:** compact date strip showing observation quality over time.
- **Delta chips:** ▲ ▼ with value, never colour alone.
- **Before/after curtain** (see Map).

Libraries: Recharts for line and area charts to move fast; custom SVG for ring dials (full control over morphing); visx if charts need deeper customisation.

## 8. Motion

### 8.1 Character

**Fluid** (continuous, no abrupt starts), **organic** (spring physics, slight settle, subtle idle breathing), **morphing** (shapes and states transform into each other instead of swapping). Restrained overshoot: Apple calm with Google expression.

### 8.2 Tokens

| Token | Value |
|---|---|
| dur-instant | 90 ms (press feedback) |
| dur-quick | 160 ms (hover, toggles) |
| dur-standard | 260 ms (panels, tabs) |
| dur-expressive | 420 ms (morphs, chart changes) |
| dur-cinematic | 700 ms (ring intro, brief reveal) |
| dur-camera | 1400 ms (map fly-to) |
| ease-standard | cubic-bezier(0.2, 0, 0, 1) |
| ease-enter | cubic-bezier(0.05, 0.7, 0.1, 1) |
| ease-exit | cubic-bezier(0.3, 0, 0.8, 0.15) |
| spring-fluid | stiffness 220, damping 26 (no visible overshoot) |
| spring-organic | stiffness 140, damping 18 (about 2–3 % overshoot) |
| spring-snappy | stiffness 400, damping 32 (about 1–2 % overshoot) |

Use the `motion` library, which KokonutUI components already depend on, so there is a single animation engine.

### 8.3 Choreography rules

1. Animate `transform`, `opacity` and `filter` only; never layout properties.
2. Enter with 8–12 px translate plus fade on `ease-enter`; exit at about 70 % of the enter duration on `ease-exit`.
3. Stagger 32 ms per item, capped at 8 items.
4. Shared elements keep identity across states using `layoutId`: marker → inspector header, ranking row → site detail, tab indicator, chip → panel (container transform).
5. Numbers tween rather than swap; digits use tabular figures.
6. Maximum six simultaneous animations on mobile.

### 8.4 Page transitions

The map never unmounts, so there is **no full-page transition**. A route change is: camera fly (`dur-camera`) running in parallel with the inspector content crossfading and shifting 24 px (`dur-standard`). Top bar and rail persist untouched. This gives the ‘one continuous space’ feel that makes transitions smooth.

### 8.5 Morphing catalogue

- Priority dot ↔ ranked ring marker ↔ list row
- Tab indicator blob sliding between tabs
- Headline text morph for status words and key numbers (KokonutUI Dynamic Text), used sparingly
- Chart path morph on range change
- Layer toggle: icon fill morphs between off and on
- Loader dots morph into a checkmark on success

### 8.6 Reduced motion

Honour `prefers-reduced-motion` and offer an in-app toggle. Under reduced motion: all springs become 120 ms opacity crossfades, camera fly-to becomes a short ease or an instant jump, idle breathing and looping pulses stop, ring and chart intros render in final state. Information is never conveyed by motion alone.

## 9. Micro-interactions and visual indications

| Element | Behaviour |
|---|---|
| Button | Hover lifts fill about 4 % in 120 ms; press scales to 0.97 on spring-snappy; loading swaps label for a three-dot loader; success morphs into a check |
| Switch | Thumb stretches during travel, settles with spring-organic |
| Slider | Thumb grows from 20 to 28 px while dragging; value bubble follows |
| Tabs | Sliding blob indicator |
| Map feature hover | Halo lifts, glass tooltip after 120 ms |
| Ranking row hover | Tonal wash sweeps left to right in 160 ms, sparkline draws |
| Live data | Accent dot breathes (scale 1 → 1.15 over 2.4 s) beside ‘Updated 3 min ago’; turns data-warn with an icon when stale |
| Chat query result | Matching features highlight on the map in a 32 ms stagger while the answer streams |
| AI thinking | Step list with live log and elapsed time (KokonutUI AI State Loading) |
| Confidence | Chip with a three-segment bar and the percentage in text |
| Review status | **Suggested** (hollow dot) → **Reviewed** (check) → **Approved** (solid check, confirmed with Slide to Confirm) |
| Toast | Bottom-centre glass, rises 16 px, auto-dismiss 5 s, pauses on hover, `aria-live=polite` |
| Empty state | One line and one action over a faint animated topographic contour pattern |
| Error | Icon plus text inline, with a retry action; never colour alone |
| Skeleton | Tonal blocks with a slow 1.6 s sheen; replaced by content with a fade |
| Measure tool | Cursor becomes a crosshair; live distance in the Mono style |

## 10. Components and sources

### 10.1 Sourcing policy

- **coss ui** is the primitive and base layer: Base UI behaviour with Tailwind v4 styling, copied into the codebase through the shadcn CLI. It is the default for anything interactive and structural.
- **KokonutUI** supplies animated and interactive components, installed through its shadcn registry.
- **Other kits** only where neither covers a need.
- Do not build primitives from scratch, and do not use the card component from any kit.

### 10.2 Component map

| Need | Source | Notes |
|---|---|---|
| Button, Input, Textarea, Select, Checkbox, Radio, Switch, Slider, Toggle, Toggle Group | coss ui | Restyle to tokens; remove any border treatments |
| Tabs, Accordion, Tooltip, Popover, Dialog, Drawer/Sheet, Toast, Toolbar, Table, Avatar, Badge, Skeleton, Progress | coss ui | Confirm each exists in the registry before relying on it |
| Chat panel for conversational map querying | coss ui Chat family | Includes composer and scroll hooks; adapt visuals to canvas style |
| Brief approval | KokonutUI Slide to Confirm | Human-in-the-loop sign-off |
| AI progress | KokonutUI AI State Loading | Agent steps for queries and brief generation |
| Status and headline morphs | KokonutUI Dynamic Text | Sparingly |
| Date or time picking | KokonutUI Wheel Picker (mobile), coss ui calendar and popover (desktop) | |
| Opacity or threshold control | KokonutUI Liquid Slider or Detent Dial | Use where a tactile control adds value |
| Loader | KokonutUI Loader | Re-tint to accent |
| Map | react-leaflet + Leaflet 1.9.x, Leaflet.markercluster for clusters | |
| Charts | Recharts, custom SVG rings | |
| Command palette | coss ui command if available, otherwise cmdk | |
| Tables, virtual lists | TanStack Table and TanStack Virtual | Priority ranking with many sites |
| Icons | Lucide, 1.5 px stroke, 20 px | One icon set only |

Browse kokonutui.com/llms.txt for a one-line description of every KokonutUI component before building anything animated from scratch.

### 10.3 Install

Prerequisites: React 19 and Tailwind CSS v4.

```bash
# 1. coss ui first (primitives, neutral tokens, base styles)
npx shadcn@latest add @coss/ui
npx shadcn@latest add @coss/chat

# 2. KokonutUI registry: add to components.json
#    { "registries": { "@kokonutui": "https://kokonutui.com/r/{name}.json" } }
npx shadcn@latest add https://kokonutui.com/r/utils.json
npx shadcn@latest add @kokonutui/slide-to-confirm
npx shadcn@latest add @kokonutui/ai-loading
```

The `ai-loading` name is a guess from the docs path; confirm each component’s exact registry name on its docs page.

**Conflict rule:** KokonutUI components pull in shadcn/ui primitives such as button as dependencies, and those would land in the same `components/ui` folder as coss ui’s Base UI versions. Install coss ui first, and when adding a Kokonut component, decline any overwrite of an existing coss primitive and import the coss one instead.

**Map install:** Leaflet touches `window`, so in Next.js or any SSR framework load the map component client-side only (`dynamic(() => import('./map'), { ssr: false })`). Import `leaflet/dist/leaflet.css` once, and use `L.divIcon` for markers so the bundler’s default-icon path problem never comes up.

```bash
npm i leaflet react-leaflet leaflet.markercluster
npm i -D @types/leaflet @types/leaflet.markercluster
```

## 11. Screen compositions

| Screen | Composition |
|---|---|
| Overview | Full-bleed map, overview rings bottom-left, timeline bottom, rail left, empty inspector |
| Site inspector | Selected site on map, inspector with hero photo or imagery curtain, ring dials for change and confidence, change-over-time line, GEDI and terrain facts, field reports, ‘Generate brief’ |
| Priority ranking | Inspector list: rank number, name, slim ramp bar, sparkline, delta chip; hovering a row highlights the map feature |
| Conversational query | Command field expands into the chat panel; answer streams while matches light up on the map |
| Brief | Inspector widens to 480 px; document layout on the sheet with sections revealing in stagger; sticky review-status header; Slide to Confirm at the end |
| Layers and settings | Rail expansion plus a settings sheet: theme, CVD-safe palette, reduced motion, units |

Content voice: concise, factual, no marketing tone. Dates in Asia/Manila time, numbers formatted for en-PH, coordinates in decimal degrees with Mono style, units always shown.

## 12. Accessibility (WCAG 2.2 AA)

Border-less and card-less layouts remove cues users rely on, so the following are mandatory.

- **Contrast:** text 4.5:1 (3:1 for 18 px+ or 14 px bold); UI components and meaningful graphics 3:1. Controls get a **tonal fill** that reaches 3:1 against their surface, since there are no borders to carry that contrast.
- **Over the map:** all text sits on a veil or glass that guarantees contrast across satellite and light basemaps; test against the brightest and darkest imagery.
- **Focus:** 2 px accent ring with 2 px offset on every interactive element. Floating overlays must never cover the focused element (WCAG 2.4.11), so sheets and toasts scroll or shift to keep it visible.
- **Keyboard:** full operability including the map: arrows pan, + and − zoom, Enter selects the focused feature, Esc closes the sheet, ⌘K or Ctrl K opens the command field. Skip links for map, rail and inspector. Logical tab order: top bar, rail, map, inspector, timeline.
- **Map alternative:** a ‘List view’ toggle presents priority sites and results as an accessible table, so no task is map-only.
- **Charts:** summary label plus an expandable data table; scrub is keyboard operable.
- **Colour:** never the sole carrier of meaning; CVD-safe palette available.
- **Target size:** 44 px for primary touch targets (24 px absolute minimum elsewhere).
- **Motion:** reduced-motion behaviour per Section 8.6; no flashing; looping animation stops after three cycles or offers pause (WCAG 2.2.2).
- **Live content:** chat and brief streaming announced through `aria-live=polite`; toasts use `role=status`.
- **Reflow and zoom:** usable at 200 % zoom and at 320 px width; text resizable.
- **Language and semantics:** landmark regions for header, nav, main (map), complementary (inspector).

## 13. Tokens in code

Map these onto coss ui’s semantic variables so one theme layer drives both libraries.

```css
:root {
  --bg-canvas: #0B0D0E;
  --surface-1: #121617;
  --surface-2: #1A1F21;
  --surface-3: #232A2D;
  --glass: rgba(14, 17, 18, 0.64);
  --text-primary: #F2F5F4;
  --text-secondary: #A9B3B0;
  --text-tertiary: #7C8784;
  --accent: #4FD1E8;
  --on-accent: #04181C;
  --data-loss: #FF6B57;
  --data-warn: #FFB84D;
  --data-gain: #5BD68A;
  --data-stable: #8A96A3;
  --radius-control: 10px;
  --radius-surface: 20px;
  --dur-quick: 160ms;
  --dur-standard: 260ms;
  --dur-expressive: 420ms;
  --dur-camera: 1400ms;
  --ease-standard: cubic-bezier(0.2, 0, 0, 1);
  --ease-enter: cubic-bezier(0.05, 0.7, 0.1, 1);
  --ease-exit: cubic-bezier(0.3, 0, 0.8, 0.15);
  --font-ui: Manrope, system-ui, sans-serif;
  --font-mono: 'JetBrains Mono', ui-monospace, monospace;
}

@media (prefers-reduced-motion: reduce) {
  :root { --dur-quick: 1ms; --dur-standard: 120ms; --dur-expressive: 120ms; --dur-camera: 1ms; }
}
```

Expose the same values to Tailwind v4 through `@theme` so utilities such as `bg-surface-2` and `text-secondary` exist, and to Motion through a small `motion-tokens.ts` file holding the spring configs from Section 8.2.

## 14. Night-one build order

Given the one-night prototype goal, build in this order and stop when time runs out; each step leaves a coherent product.

1. **Foundation:** tokens, fonts, coss ui install, dark theme, full-bleed Leaflet canvas with Marinduque fly-in and the three-basemap switch.
2. **Instruments:** top bar, layer rail, overview rings with count-up animation.
3. **Selection loop:** priority markers, inspector sheet with ring dials and one line chart, camera padding.
4. **Conversational query:** coss chat panel, streaming answer, map highlight, AI State Loading.
5. **Brief and review:** generated brief view, review status, Slide to Confirm.
6. **Polish if time allows:** timeline scrubber, before/after curtain, light theme, CVD-safe palette, reduced-motion toggle, list view.

Cut first: hillshade layer, heat strip, measure tool, Wheel Picker, Detent Dial.

## 15. Do and don’t, QA checklist

**Do:** keep the map mounted; use tokens for every value; pair colour with icon or label; show data freshness and confidence; test over both satellite and light basemaps; keep one easing language.

**Don’t:** add cards, borders or boxed KPI tiles; place text directly on imagery; add a second icon set or font family; animate layout properties; interpolate across cloud gaps; ship a screen that cannot be used with a keyboard.

**Pre-release checklist**

- [ ] No border or card anywhere except focus rings
- [ ] All text and controls pass contrast on every basemap
- [ ] Tab through every screen with the keyboard, including the map
- [ ] Reduced-motion mode removes all springs and loops
- [ ] Rings and charts have labels and data-table alternatives
- [ ] CVD-safe palette checked with a simulator
- [ ] 60 fps while panning with two glass surfaces visible on a mid-range phone
- [ ] Attribution visible on every basemap and layer
