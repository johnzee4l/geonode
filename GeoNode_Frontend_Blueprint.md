# GeoNode — Frontend Blueprint

Environmental Intelligence for Water Security · DENR-PENRO Marinduque · Revised 1 December 2026

## 1. Purpose and scope

This blueprint defines a **React frontend-only build** of the GeoNode platform. It covers the interface, pages, routes, state and client-side logic. It does not cover servers, databases, data pipelines or model training.

**The rule for this build:** every backend process is hardcoded behind a service layer, but the product must feel like a fully operating system. A reviewer clicking through it should not be able to tell that no server exists.

What is in scope:

- All pages, routes, forms, tables, dialogs and navigation for every access level
- Role-based access (login, route guards, permission flags)
- Interactive map with layers, inspector and comparison tools
- Client-side logic: WSVI re-weighting, priority ranking, rule-based recommender, anomaly flagging, report generation, scripted bilingual chat
- A seed dataset for Marinduque, consistent across every screen

What is out of scope:

- Any real backend, database, authentication provider or API
- Data pipelines, model training or satellite processing
- Photo, drone or aerial image analysis, and any UI implying it. Field records have no image upload.

## 2. Product summary

**Core question:** Where is water security at risk in Marinduque, why, who is exposed, and which intervention should come first?

**Headline outputs:** a Water Security Vulnerability Index (WSVI) per sub-watershed, recharge and retention zones, exposed communities, ranked priority sites and intervention recommendations.

**Outcome:** drought and El Niño resilience through rehabilitation, reforestation, river and spring protection, rainwater harvesting, erosion control and water-storage planning.

One analytical engine feeds two surfaces. The **public surface** shows generalised, published, plain-language results. The **DENR surface** shows detailed results, drivers, confidence and operational tools.

## 3. Access levels and permissions

| Level | Who | Can do |
| --- | --- | --- |
| Public | Anyone | Public dashboard, maps, rainfall and weather, published vulnerability, advisories, published reports |
| Registered public | Self-registered account (instant, no approval) | Everything public, plus saved locations and community observations that go live immediately |
| DENR personnel | Government account | Detailed datasets, analytics, recommendations, field validation, reports, plans, projects |
| Administrator | Designated admin | Manage users, permissions and data sources, plus all DENR capabilities |

| Capability | Public | Registered | DENR | Admin |
| --- | --- | --- | --- | --- |
| Public dashboard, maps, weather, advisories, published reports | Yes | Yes | Yes | Yes |
| Save locations, submit observations | – | Yes | Yes | Yes |
| Detailed datasets and analytics | – | – | Yes | Yes |
| Review recommendations | – | – | Yes | Yes |
| Record field validations | – | – | Yes | Yes |
| Reports, intervention plans | – | – | Yes | Yes |
| Projects and impact monitoring | – | – | Yes | Yes |
| Users, permissions, data sources, audit log | – | – | – | Yes |

DENR sub-permissions are flags on the DENR role: `analyst`, `fieldValidator`, `projectManager`. Route guards and UI controls read these flags. Controls the user cannot use are hidden, not disabled, except where seeing them explains a limit.

## 4. Tech stack and structure

| Concern | Choice |
| --- | --- |
| Framework | React 18 with TypeScript, Vite |
| Routing | React Router v6 with nested layouts and route guards |
| Map | Leaflet through react-leaflet, three keyless basemaps (Satellite, Dark, Light) |
| State | Zustand for session, map and UI state; TanStack Query over the service layer for data |
| Styling | Tailwind CSS with design tokens as CSS variables |
| Charts | Recharts |
| Forms | React Hook Form with Zod validation |
| i18n | i18next, English and Tagalog |
| Export | Browser print stylesheet for PDF, client-side CSV |

```
src/
  app/            router, providers, route guards
  pages/          public/, account/, denr/, admin/
  components/     map/, charts/, rings/, inspector/, chat/, forms/, ui/
  services/       api/ (async facades), engine/ (client-side logic), session/
  data/           seed/ (JSON, GeoJSON), glossary, templates
  i18n/           en.json, tl.json
  styles/         tokens.css
  types/          domain types
```

## 5. Simulated backend

The UI never reads seed files directly. It calls an async **service layer** that behaves like a network API.

**Behaviour rules**

- Every call returns a Promise with a randomised latency of 250 to 900 ms. Heavy operations (report generation, chat replies, recommendation runs) take 1.5 to 4 s and show staged progress.
- Writes go to an in-memory store hydrated from the seed and persisted to `localStorage`, so created records survive a reload.
- Each write appends an audit entry (actor, action, target, timestamp). The admin audit log reads from it.
- All seed dates are stored as offsets from the current date, so timestamps always look recent and monthly series always end at the latest complete month.
- Sessions use an opaque token with an expiry. Expiry shows a standard "session expired" sign-in prompt and returns the user to their page.
- Validation, empty, loading and error states exist for every screen. Errors are not triggered randomly.

**Services**

| Service | Responsibility |
| --- | --- |
| `auth` | Sign in, sign out, instant registration, session, role and flags |
| `geo` | Municipalities, barangays, sub-watersheds, layer catalogue, overlays |
| `indicators` | Monthly indicator series per unit, anomalies, trends, outlook |
| `wsvi` | Component scores and class per unit |
| `zones` | Recharge and retention zones |
| `priority` | Priority sites |
| `recommendations` | Recommendations and review status |
| `observations` | Community observations, public flags and optional DENR verification |
| `validations` | Field validation records |
| `reports` | Report drafts, generation, review status |
| `plans`, `projects` | Intervention plans, projects, milestones, impact snapshots |
| `advisories` | Published advisories by audience |
| `weather` | Current conditions, hourly and 7-day forecast, rainfall, air quality, marine |
| `sensors` | Station list and readings |
| `chat` | Scripted bilingual assistant |
| `admin` | Users, permissions, data sources, audit log |

**Computed live in the client** (real logic over seeded inputs)

- WSVI from component scores and adjustable weights
- Priority ranking when weights or filters change
- Recommender rules over the signals of each unit
- Anomaly flags from monthly series against a seasonal baseline
- Report text assembled from computed facts

**Hardcoded outputs** (shipped as static data)

- Satellite-derived indicator series, land-cover results, recharge and retention zones
- Drought outlook with confidence band and backtest error
- Weather, air quality, marine and sensor readings (varied by time of day so values move plausibly between visits)

## 6. Seed data specification

All screens, the chat and generated reports read the same data, so numbers never disagree.

| Entity | Volume and notes |
| --- | --- |
| Geography | Island of Marinduque (about 13.4°N, 122.0°E), six municipalities: Boac, Mogpog, Gasan, Buenavista, Torrijos, Santa Cruz. Simplified GeoJSON boundaries. |
| Sub-watersheds | 10 to 12, named after real rivers and creeks where known (for example Boac River, Mogpog River, Santa Cruz River), each assigned to one or more municipalities |
| Barangays | At least 30 across all municipalities, with population and cropland area |
| Indicator series | 36 months per sub-watershed: NDVI, NDMI, BSI, NBR, MNDWI, rainfall, SPI-3, temperature, soil moisture. Include at least three clear anomalies and one drying trend. |
| WSVI | One score per sub-watershed per month, spread across all four classes, with a visible rise in dry months |
| Zones | Recharge and retention classes (high, moderate, low) with confidence per zone |
| Priority sites | 15, linked to sub-watersheds |
| Recommendations | About 20, covering all seven recommendation types and all four statuses |
| Community observations | 25 across Published, Verified, Follow-up and Hidden, mixed English and Tagalog |
| Field validations | 8 linked to recommendations or sites |
| Reports | 6 (3 published, 2 in review, 1 draft) |
| Intervention plans and projects | 4 plans, 5 projects with milestones and impact snapshots |
| Advisories | 8 across farmers, LGU and DA, fisherfolk, reforestation teams and NGOs |
| Sensors | 6 stations (rain, soil moisture, water level) with 7 days of readings |
| Users | 8 to 10 across all levels (see below) |
| Audit log | 60 or more entries across users and dates |

**Seeded accounts** (credentials are for the build team only and are never shown in the interface)

| Role | Name (example) | Flags |
| --- | --- | --- |
| Administrator | System Administrator | all |
| DENR personnel | Environmental analyst | `analyst` |
| DENR personnel | Field validator | `fieldValidator` |
| DENR personnel | Project officer | `projectManager` |
| Registered public | Farmer, Mogpog | – |
| Registered public | Resident, Boac | – |

Use realistic Filipino names, office titles and barangay names. No placeholder text anywhere.

## 7. Routes and pages

### 7.1 Public surface

| Route | Page | Content |
| --- | --- | --- |
| `/` | Public dashboard | Island map, drought status summary rings, rainfall and weather card, municipality status list, latest advisories |
| `/map` | Public map | Limited layer set, plain-language legend, municipality and watershed popups with published status |
| `/municipalities/:id` | Municipality status | Published vulnerability class, rainfall trend, advisories, nearby water sources |
| `/weather` | Weather and rainfall | Current, hourly, 7-day, rainfall history, air quality, marine conditions |
| `/advisories`, `/advisories/:id` | Advisories | Filter by audience and municipality |
| `/reports`, `/reports/:id` | Published reports | Reader view of approved reports |
| `/about` | Data and methodology | Layer sources, update cadence, how scores are produced, limitations |
| `/login`, `/register` | Access | Sign in, create account (signed in immediately after registering) |
| `/account/locations` | Saved locations | Registered users: saved places with current status and alerts |
| `/account/observations`, `/account/observations/new` | My observations | Submit and track community observations |
| `*` | Not found | Standard 404 page |

### 7.2 DENR surface (`/app`, requires DENR or Admin)

| Route | Page | Content |
| --- | --- | --- |
| `/app` | Operations overview | Ring dials, alert feed, top priority sites, review queue counts, drought outlook, active projects |
| `/app/map` | Map workspace | Full layer rail, inspector, before and after comparison, month scrubber, chat panel, weights drawer |
| `/app/watersheds` | Sub-watersheds | Table and map of WSVI, class, trend and top drivers |
| `/app/watersheds/:id` | Watershed assessment | WSVI breakdown, drivers, indicator charts, exposure, recharge and retention, recommendations, validations |
| `/app/analytics/anomalies` | Anomalies | Flags by severity, indicator and period, with series charts |
| `/app/analytics/outlook` | Trend and outlook | Trend results, drought outlook with confidence band and backtest error |
| `/app/analytics/land-cover` | Land cover | Class map, area statistics, change between years |
| `/app/priority` | Priority sites | Ranked list with score breakdown, filters, live re-ranking |
| `/app/recommendations`, `/app/recommendations/:id` | Recommendations | List by status; detail with evidence, confidence, agencies, review actions |
| `/app/observations` | Observation review | Live feed with verify, request follow-up, hide; public flags listed first |
| `/app/validations`, `/app/validations/new`, `/app/validations/:id` | Field validation | Records and entry form |
| `/app/reports`, `/app/reports/new`, `/app/reports/:id` | Reports | List, generator, section editor with review states |
| `/app/plans`, `/app/plans/:id` | Intervention plans | Plan editor and approval |
| `/app/projects`, `/app/projects/:id` | Projects | Milestones, agencies, status, impact against baseline |
| `/app/advisories` | Advisory management | Draft, schedule and publish advisories by audience |
| `/app/sensors` | Ground stations | Station map, latest readings, short history |
| `/app/settings` | Settings | Profile, language, notification preferences, model weights |

### 7.3 Administrator surface (`/admin`, requires Admin)

| Route | Page | Content |
| --- | --- | --- |
| `/admin/users` | Users and permissions | Create government accounts, assign role and DENR flags, deactivate |
| `/admin/data-sources` | Data sources | Source list with status, last update, cadence and licence note |
| `/admin/audit` | Audit log | Filter by user, action and date; export CSV |

### 7.4 Guards and redirects

- Signed-out users opening `/app` or `/admin` are sent to `/login` and returned afterwards.
- A signed-in user without the right role sees a standard "no access" page, not a redirect loop.
- DENR sub-permission flags control actions inside pages (for example only `fieldValidator` can submit a validation).
- Government accounts are created by an administrator only. There is no DENR self-sign-up.

## 8. Feature specifications

### 8.1 Map workspace

- Leaflet canvas fills the viewport. Basemap switcher: Satellite, Dark, Light.
- **Layer rail** groups:
  - Conditions: vegetation, soil moisture, rainfall, temperature, surface water, air quality, coastal
  - Water security: WSVI, recharge, retention, exposure
  - Interventions: priority sites, projects
  - Community: observations, saved locations
- Layers render from the static overlays (grid or polygon choropleth). Each layer has an opacity slider and a legend.
- **Trust marker** on every layer: source, date, resolution, confidence, update cadence.
- **Month scrubber** steps through the 36-month series and recolours indicator layers.
- **Inspector** opens on click of a sub-watershed, grid cell, site or observation: WSVI, class, top three drivers, indicator sparkline, exposure, recommendations, linked records.
- **Before and after curtain** compares two months of a satellite index (for example NDMI) with a draggable divider. No photo or image interpretation.
- Gaps from cloud cover are shown as hatched "no usable observation" cells, not interpolated.
- The public map exposes a reduced rail and an inspector without drivers.

### 8.2 Water Security Vulnerability Index

Score from 0 to 100 per sub-watershed and month, computed in the client from component scores and weights.

| Component | Indicators (weight) | Total |
| --- | --- | --- |
| Hazard | Rainfall deficit via SPI-3 (0.15); vegetation moisture stress via NDMI anomaly (0.10); surface-water decline (0.10) | 0.35 |
| Sensitivity | Erosion risk (0.10); canopy loss (0.10); bare-soil fraction (0.10) | 0.30 |
| Exposure | Population (0.15); cropland (0.10) | 0.25 |
| Low adaptive capacity | Distance to perennial water, protected spring or storage (0.10) | 0.10 |

Classes: 0 to 24 Low, 25 to 49 Moderate, 50 to 74 High, 75 to 100 Critical.

- Every score displays its **top three drivers**, found by ranking each indicator's weighted contribution.
- **Weights drawer** (DENR only): sliders per indicator that auto-normalise to 1.0, a reset to default action, and a named weight set. Changing weights recomputes WSVI, classes, the priority ranking and the overview rings immediately.
- The public surface shows class and a plain-language sentence only.

### 8.3 Recharge and retention zones

- Two map layers with high, moderate and low classes and a confidence label per zone.
- Zone inspector lists the contributing factors (slope, land cover, soil permeability, rainfall, drainage density, geology for recharge; topographic wetness, slope, soil, land cover, flow accumulation for retention).
- Labelled as a remote-sensing screening. Candidate storage or retention sites show a "requires field validation" tag.
- Where a factor is unavailable (geology), the zone shows a lower confidence label with the reason.

### 8.4 Anomaly detection

- Z-score of each monthly value against that unit's seasonal baseline, computed client-side from the series.
- Severity: Watch, Elevated, Severe. Indicators: NDVI, NDMI, surface-water extent, rainfall.
- Alert feed on the overview and map; each alert links to its unit, period and chart with the baseline band.
- Acknowledge and dismiss actions are recorded in the audit log.

### 8.5 Trend and predictive outlook

- Per-unit trend result (rising, stable, declining) with direction and significance label.
- Drought outlook for the next 1 to 3 months with a confidence band, a plain statement of the El Niño signal, and a backtest error figure.
- Presented as an outlook, never a guarantee. Public surface shows a simplified outlook bar per municipality.

### 8.6 Land-cover classification

- Class map: forest, other vegetation, cropland, bare and built, water.
- Area statistics per sub-watershed and municipality, and a change table between two years.
- Click a class in the chart to highlight it on the map.

### 8.7 Priority sites

Priority = WSVI × impact × feasibility.

- Impact is the exposed population and cropland the intervention would protect.
- Feasibility combines road access, slope and a land-status flag.
- Table shows rank, site, watershed, municipality, score, drivers and recommended intervention. Expanding a row shows the score breakdown.
- Filters: municipality, watershed, class, intervention type, status. Ranking recalculates when weights change, with a short row-reorder animation.
- "Create recommendation" and "Open on map" actions per row.

### 8.8 Intervention recommender

Rule-based and explainable. Rules run in the client over each unit's signals.

| Signal pattern | Recommendation |
| --- | --- |
| Steep slope, high erosion risk, bare or degraded cover | Erosion control and slope stabilisation |
| High recharge potential with degraded cover | Reforestation and recharge-zone protection |
| Low vegetation inside the stream buffer | River protection and riparian buffer restoration |
| Drying spring reported near a headwater or perennial stream | Spring protection and source-area rehabilitation |
| Exposed settlements, low adaptive capacity, adequate wet-season rainfall | Rainwater harvesting |
| High retention potential, high runoff, dry-season deficit | Water-retention structures and water-storage planning, with LGU and NIA |
| Cropland under high deficit | Crop adjustment and efficient-irrigation advisory, with DA |

Each recommendation shows evidence (the signals that fired), confidence, suggested coordinating agencies and status: **Suggested, Reviewed, Approved, Rejected**.

- Detail page has a "Why this recommendation" panel listing the fired rules and the values behind them.
- Status changes require a note, are limited to DENR users, and are written to the audit log.
- Approving a recommendation offers "Create intervention plan".

### 8.9 Crop and sector advisories

Advisories are written content tied to the outlook, soil moisture and local suitability, grouped by audience.

| Audience | Content |
| --- | --- |
| Farmers | What to plant and when, given the outlook |
| DA and LGU | Suitable areas and risk zones |
| Fisherfolk | Coastal and sea-condition indicators |
| Reforestation teams | Priority planting zones with survival risk |
| NGOs | Shareable site lists and maps |

Public users read published advisories. DENR users draft, preview and publish them from `/app/advisories`.

### 8.10 Conversational assistant (English and Tagalog)

A chat panel on the map workspace and the public dashboard. It is a scripted intent engine behind the `chat` service, with an interface that behaves like a real assistant: typing indicator, streamed text, follow-up suggestion chips, copy, and clear conversation.

- Intents: `get_indicator`, `rank_sites`, `explain_site`, `summarise_area`, `find_recharge_zones`, `recommend_interventions`, `draft_report`.
- Intent matching uses keyword and pattern rules in both languages, with place names resolved to sub-watersheds and municipalities.
- Replies are built from the live computed data (current WSVI, rankings, recommendations), so they match every other screen.
- Each reply can trigger a **map action**: fly to, highlight, or switch layer.
- Replies follow the user's language. Fixed terms come from a glossary: drought (tagtuyot), water scarcity (kakulangan sa tubig), river (ilog), spring (bukal), forest (kagubatan), rain (ulan).
- Unrecognised questions get a graceful fallback with suggested questions, never an error.
- Public users get plain-language answers from published layers. DENR users also get drivers and confidence.
- Example prompts to support:
  - English: "Which watersheds are most at risk of water scarcity this dry season?"
  - Tagalog: "Aling mga lugar ang pinakamataas ang panganib ng kakulangan sa tubig?"

### 8.11 Reports and intervention plans

- Generator: choose type (technical assessment, area brief, intervention plan), scope (watershed or municipality), period and language.
- Generation runs through staged progress ("Compiling indicators", "Scoring vulnerability", "Drafting sections") and produces a structured document from templates filled with computed facts.
- Editor: sections with editable text, an evidence table, charts and a map snapshot. Labelled **AI-assisted** with confidence.
- Review states: Draft, In review, Approved, Published. Only Approved reports can be published to the public surface.
- Export: print stylesheet to PDF and CSV for tables.
- Intervention plans link to a recommendation, list actions, responsible agencies, timeline and budget lines, and go through Draft, In review, Approved.

### 8.12 Community observations

Registered users submit an observation: type (water shortage, drying source, visible degradation, other), place (map pick or barangay), date, description in English or Tagalog, and consent to public display at generalised precision.

No DENR approval is needed for publication.

1. On submission the observation goes **live immediately** on the public map at generalised precision, with status Published.
2. Any signed-in user can use "Report this observation" on an entry that looks inappropriate. Flagged entries move to the top of the DENR review feed.
3. A DENR validator can open any observation with its location and nearby indicators, then **verify** it, **request follow-up** with a note, or **hide** it. Verification is optional and happens after publication.
4. Verified observations show a "Verified by DENR-PENRO" badge and are counted as ground truth in the unit's inspector. Unverified ones are labelled "Community report".
5. The submitter sees status changes in "My observations" and in notifications. Hidden entries disappear from the public map and show the submitter a short explanation.

### 8.13 Field validation

- Form: linked recommendation or site, visit date, validator, site conditions checklist, outcome (supports, partly supports, does not support), notes, follow-up required.
- Saving a validation updates the linked recommendation to Reviewed or Rejected after confirmation.
- No photo or file upload fields.

### 8.14 Projects and impact monitoring

- Projects are created from approved plans: name, site, agencies (LGU, NIA, DA, NGOs), status, milestones with due dates and completion.
- Impact tab compares WSVI and key indicators now against the baseline captured at project start, with a before and after chart.
- Project list shows status, progress and next milestone, with overdue highlighting.

### 8.15 Public dashboard, saved locations and notifications

- Dashboard rings: drought outlook level, rainfall versus normal, share of area in High or Critical class, communities exposed, latest advisory count.
- Registered users save locations (map pick or search) and see each location's current class, rainfall and active advisories. A bell icon holds notifications such as status changes, advisory publication and observation verification results.

### 8.16 Ground stations (DENR)

- Station map and table with rain, soil moisture and water-level readings, last-seen time, battery and signal status.
- Seven-day charts per station. Reading values are seeded and shift with time of day.
- Offline station example included, with a visible "last seen" age.

### 8.17 Language

- English and Tagalog toggle in the top bar, persisted per user.
- All interface text, generated reports, advisories and chat follow the selected language. Both language files must be complete before release.

## 9. Domain types

Core TypeScript interfaces the service layer returns. Names are fixed so the layer can later be replaced by a real API.

```ts
type Role = 'public' | 'registered' | 'denr' | 'admin';
type DenrFlag = 'analyst' | 'fieldValidator' | 'projectManager';
type WsviClass = 'Low' | 'Moderate' | 'High' | 'Critical';
type RecStatus = 'Suggested' | 'Reviewed' | 'Approved' | 'Rejected';
type ObsStatus = 'Published' | 'Verified' | 'FollowUp' | 'Hidden';
type ReportStatus = 'Draft' | 'InReview' | 'Approved' | 'Published';

interface User { id: string; name: string; email: string; role: Role; flags: DenrFlag[]; office?: string; language: 'en' | 'tl'; active: boolean }
interface SubWatershed { id: string; name: string; municipalityIds: string[]; areaKm2: number; geometry: GeoJSON.Geometry }
interface Barangay { id: string; name: string; municipalityId: string; population: number; croplandHa: number; centroid: [number, number] }
interface LayerMeta { id: string; group: string; label: string; source: string; date: string; resolution: string; confidence: 'High' | 'Medium' | 'Low'; cadence: string; visibility: 'public' | 'denr' }
interface IndicatorPoint { unitId: string; month: string; ndvi: number; ndmi: number; bsi: number; nbr: number; mndwi: number; rainfallMm: number; spi3: number; tempC: number; soilMoisture: number }
interface WsviComponents { unitId: string; month: string; spi3: number; ndmiAnomaly: number; waterDecline: number; erosion: number; canopyLoss: number; bareSoil: number; population: number; cropland: number; adaptiveGap: number }
interface WsviResult { unitId: string; month: string; score: number; class: WsviClass; drivers: { key: string; contribution: number }[]; weightSetId: string }
interface Anomaly { id: string; unitId: string; indicator: string; period: string; z: number; severity: 'Watch' | 'Elevated' | 'Severe'; acknowledged: boolean }
interface Zone { id: string; kind: 'recharge' | 'retention'; class: 'High' | 'Moderate' | 'Low'; confidence: 'High' | 'Medium' | 'Low'; factors: Record<string, number>; geometry: GeoJSON.Geometry }
interface PrioritySite { id: string; name: string; unitId: string; municipalityId: string; impact: number; feasibility: number; recommendedType: string }
interface Recommendation { id: string; type: string; unitId: string; siteId?: string; evidence: string[]; confidence: 'High' | 'Medium' | 'Low'; agencies: string[]; status: RecStatus; reviewNote?: string; updatedAt: string }
interface Observation { id: string; authorId: string; type: string; place: { lat: number; lng: number; barangayId: string }; date: string; text: string; language: 'en' | 'tl'; status: ObsStatus; flagCount: number; reviewerId?: string; note?: string }
interface FieldValidation { id: string; targetId: string; validatorId: string; visitDate: string; checklist: Record<string, boolean>; outcome: 'Supports' | 'Partly' | 'DoesNotSupport'; notes: string; followUp: boolean }
interface Report { id: string; type: string; scope: string; period: string; language: 'en' | 'tl'; status: ReportStatus; sections: { title: string; body: string }[]; generatedAt: string; authorId: string }
interface Project { id: string; name: string; planId: string; unitId: string; agencies: string[]; status: string; milestones: { id: string; title: string; due: string; done: boolean }[]; baseline: Record<string, number> }
interface Advisory { id: string; audience: string; municipalityIds: string[]; title: string; body: string; publishedAt?: string; language: 'en' | 'tl' }
interface AuditEntry { id: string; actorId: string; action: string; target: string; at: string }
```

## 10. Interface and design system

**Layout**

- Canvas-first: the map is the primary surface on `/app/map` and the public map, with panels floating above it.
- Public surface is mobile-first. DENR and admin surfaces are desktop-first and remain usable at tablet width.
- Top bar: logo, global search, language toggle, notifications, account menu. DENR surface adds a left navigation.

**Components**

- **Ring dials** for WSVI, rainfall deficit, recharge area share, communities exposed and review completion.
- **Trust markers** on layers, scores and reports: source, date, resolution, confidence, cadence.
- **Severity chips** for WSVI class, anomaly severity and recommendation status, each with colour and text so colour is never the only signal.
- Data tables with sort, filter, pagination and CSV export. Skeleton loaders, empty states with a next action, inline form validation, toasts, confirmation dialogs.

**Tokens**

- A five-step drought severity ramp (Low to Critical) used consistently on every screen.
- A water ramp for hydrologic layers.
- The brand accent uses a **non-hydrologic hue** (violet is suggested) so it never competes with water layers.
- Light and dark themes through CSS variables. Basemap follows the theme by default.

**Accessibility:** keyboard navigation, visible focus, ARIA labels on map controls, contrast-checked severity colours, and no information carried by colour alone.

## 11. Realism rules

The product must read as a live government system.

- No visible words such as "demo", "mock", "sample", "prototype", "test", "placeholder", "lorem ipsum" or "fake" in the interface, page titles, console output, file names shipped to the browser, or generated documents.
- No demo credential hints on login, no seeded-account banners, no reset-demo buttons.
- Timestamps are relative and current (for example "Updated 12 minutes ago"). Monthly series always end at the latest complete month.
- Sign-in, registration, saving, observation submission and report generation all show realistic wait states and success confirmations.
- Registration takes only a name, email and password and signs the user in straight away. There is no approval or verification step.
- Notifications, audit entries and "last edited by" labels are populated with real-looking users and offices.
- The same figure always has the same value everywhere (dashboard, inspector, chat, report).
- Limits are stated honestly in product language: screening results, confidence labels, "requires field validation", AI-assisted labels. This keeps the system credible without calling it a demo.
- A 404 page, a no-access page and a session-expired prompt exist and match the design system.
- Layers and reports carry source and licence attributions (Sentinel-2, CHIRPS, Open-Meteo, SoilGrids, ESA WorldCover, WorldPop, OpenStreetMap, and others used).

## 12. Layer catalogue (as displayed in the interface)

These are the source labels shown in trust markers and on the About and Data Sources pages. The data behind them is seeded.

| Layer | Source label | Cadence label | Visibility |
| --- | --- | --- | --- |
| Vegetation, soil exposure, burned area, cropland | Sentinel-2 L2A indices (NDVI, NDMI, BSI, NBR) | Monthly composite | Public (simplified), DENR (detailed) |
| Surface water | Sentinel-2 MNDWI; JRC Global Surface Water | Monthly | Public, DENR |
| Rainfall | CHIRPS; Open-Meteo | Daily | Public, DENR |
| Temperature, soil moisture | Open-Meteo, ERA5-Land based | Daily | Public, DENR |
| Terrain | Copernicus DEM | Static | DENR |
| Soil properties | SoilGrids | Static | DENR |
| Land cover | ESA WorldCover | Annual | Public, DENR |
| Air quality | Open-Meteo Air Quality | Hourly | Public, DENR |
| Coastal environment | Sentinel-2 turbidity and shoreline indices; Open-Meteo Marine | Monthly, hourly | Public, DENR |
| Watersheds and rivers | DEM-derived basins; OpenStreetMap waterways | Static | Public, DENR |
| Communities | PSA barangay boundaries; WorldPop | Annual | Public (generalised), DENR |
| El Niño signal | NOAA Oceanic Niño Index | Monthly | Public, DENR |
| Ground stations | Provincial sensor network | Every 15 minutes | DENR |

## 13. Build order

1. **Foundation:** Vite and TypeScript project, router, layouts, guards, tokens, i18n skeleton, service layer with the in-memory store and persistence.
2. **Seed data:** geometry, units, series, WSVI components, zones, priority sites, users, and all record types in Section 6.
3. **Public surface:** dashboard, map, municipality status, weather, advisories, reports, about, sign-in and registration.
4. **Map workspace:** basemaps, layer rail, overlays, trust markers, month scrubber, inspector, curtain.
5. **Engine in the client:** WSVI with weights drawer, priority ranking, anomalies, recommender, outlook.
6. **DENR pages:** overview, watersheds, analytics, priority, recommendations, observations, field validation.
7. **Documents and delivery:** reports, plans, projects, advisories, ground stations, assistant.
8. **Account and admin:** saved locations, my observations, notifications, users, data sources, audit log.
9. **Finish:** Tagalog completeness, loading and empty states, accessibility pass, realism-rule sweep, cross-screen data consistency check.

If time runs short, reduce depth in this order: projects, ground stations, land-cover change table, advisory scheduling.

## 14. Acceptance checklist

- Every route in Section 7 loads, is guarded correctly and has loading, empty and error states.
- Signing in as each seeded role shows only the permitted pages and actions.
- Changing WSVI weights updates scores, classes, rankings and rings together.
- The recommender shows the fired rules for every recommendation.
- A community observation appears publicly right after submission, can be flagged by a user, and can later be verified, followed up or hidden by DENR.
- A recommendation can travel from Suggested to Reviewed, Approved, plan and project.
- Chat answers in both languages, matches on-screen numbers and performs a map action.
- A report can be generated, edited, approved, published and exported to PDF.
- Switching to Tagalog translates all interface text and generated content.
- Reloading the browser keeps created records, and no screen contains any text listed in Section 11 as prohibited.
