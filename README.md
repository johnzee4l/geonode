# GeoNode

Water-security decision support for Marinduque, built for DENR-PENRO Marinduque. The interface is a React single-page application with a client-side assessment engine, a persisted workspace and role-scoped operational tools.

The two source documents remain authoritative:

- `GeoNode_Frontend_Blueprint.md`
- `geonode-design-system.md`

## Run

```bash
bun install
bun run dev
```

Open <http://127.0.0.1:5173>. The development server is bound to loopback.

```bash
bun run build     # type-check and production bundle
bun run preview   # serve the production bundle on 127.0.0.1:4173
```

## Access

Government accounts are created by an administrator only. The seeded accounts below share the access phrase `Marinduque2026!`.

| Email | Role | DENR flags |
| --- | --- | --- |
| `josefina.salcedo@denr.gov.ph` | Administrator | all three |
| `marisol.revilla@denr.gov.ph` | DENR personnel | analyst |
| `paolo.natividad@denr.gov.ph` | DENR personnel | analyst |
| `rodel.manguera@denr.gov.ph` | DENR personnel | field validator |
| `aileen.fabregas@denr.gov.ph` | DENR personnel | project manager |
| `dennis.malabanan@denr.gov.ph` | DENR personnel | field validator, project manager |
| `fermin.logmao@gmail.com` | Registered public | none |
| `lorna.dimaano@gmail.com` | Registered public | none |
| `arvin.pesigan@gmail.com` | Registered public | none |
| `editha.rodelas@gmail.com` | Registered public | none |

The access phrase is held in `src/data/seed/people.ts` and is never shown in the interface. To change it, edit that file and clear `gmarinduque.store.v3` and `gmarinduque.credentials.v1` from the browser's local storage so the workspace is seeded again.

## Routes

The build implements all 42 routes in the blueprint.

**Public (15):** `/`, `/map`, `/municipalities/:id`, `/weather`, `/advisories`, `/advisories/:id`, `/reports`, `/reports/:id`, `/about`, `/login`, `/register`, `/account/locations`, `/account/observations`, `/account/observations/new`, `*`.

**DENR (24):** `/app`, `/app/map`, `/app/watersheds`, `/app/watersheds/:id`, `/app/analytics/anomalies`, `/app/analytics/outlook`, `/app/analytics/land-cover`, `/app/priority`, `/app/recommendations`, `/app/recommendations/:id`, `/app/observations`, `/app/validations`, `/app/validations/new`, `/app/validations/:id`, `/app/reports`, `/app/reports/new`, `/app/reports/:id`, `/app/plans`, `/app/plans/:id`, `/app/projects`, `/app/projects/:id`, `/app/advisories`, `/app/sensors`, `/app/settings`.

**Administrator (3):** `/admin/users`, `/admin/data-sources`, `/admin/audit`.

## What the system does

- **One assessment behind every surface.** The Water Security Vulnerability Index is computed in the browser for 11 sub-watersheds across 36 months. Every dashboard, map popup, report, table and assistant reply reads the same monthly results and the same active weight set.
- **Role-based access.** Public, registered public, DENR personnel and administrator. DENR flags (`analyst`, `fieldValidator`, `projectManager`) hide controls that the account cannot use. Government accounts have no self-sign-up.
- **Operational workflow.** Recommendations move through Suggested, Reviewed, Approved and Rejected with a required note. Approved recommendations become plans, approved plans become projects, and projects carry milestones and baseline measurements.
- **Field evidence.** Validations record a checklist, outcome, visit date and notes. They update the linked recommendation and are kept as an append-only record.
- **Reports.** The generator assembles bilingual sections from computed facts. Reports move Draft → In review → Approved → Published, and only approved reports can be published.
- **Community observations.** Registered users publish at generalised precision immediately. DENR can verify, request follow-up or hide a report after publication.
- **Audit.** Every write records actor, action, target and time. Weights changes, status transitions, milestones, account permissions and notifications are included.
- **Two languages.** Interface chrome uses i18next with complete English and Tagalog resources. Prose uses paired strings, and advisories and reports carry both languages.

## Data and persistence

- Deterministic monthly series for 36 months, ending at the latest complete calendar month. Dates are derived at runtime, so the interface and relative timestamps stay current.
- Fixed seed data: 6 municipalities, 36 barangays, 11 sub-watersheds, 15 priority sites, 25 observations, 20 recommendations, 8 validations, 6 reports, 4 plans, 5 projects, 6 stations, 13 data sources, 72 audit entries.
- Workspace state persists in `localStorage` under `gmarinduque.store.v3`. Sessions use `gmarinduque.session.v1`. The credential register uses `gmarinduque.credentials.v1`.
- To return to the seeded state, remove those three keys and reload.

## Architecture

```text
src/
  app/            router, providers, navigation, guards
  components/     layout, map, chat, denr and UI components
  data/seed/      geography, people, monthly series, records, land cover
  i18n/           English and Tagalog resources
  lib/            formatting and language helpers
  pages/          public, account, denr and admin routes
  services/
    api/          asynchronous service layer, persistence and audit
    engine/       WSVI, recommendations, anomalies, outlook, reports, chat
  store/          session, interface and map state
  styles/         design tokens and component styles
  types/          domain model
```

The service layer adds 250–900 ms latency to ordinary reads and 1.5–4 s to heavy operations, reports progress for report generation, and writes through a single mutation path. The map uses react-leaflet with keyless Esri basemaps, custom panes for the comparison curtain, a month scrubber and a selection inspector.

## Assessment model

WSVI uses nine components with these default weights:

| Group | Component | Weight |
| --- | --- | --- |
| Hazard | Rainfall deficit via SPI-3 | 0.15 |
| Hazard | Vegetation moisture stress via NDMI anomaly | 0.10 |
| Hazard | Surface-water decline | 0.10 |
| Sensitivity | Erosion risk | 0.10 |
| Sensitivity | Canopy loss | 0.10 |
| Sensitivity | Bare-soil fraction | 0.10 |
| Exposure | Population | 0.15 |
| Exposure | Cropland | 0.10 |
| Low adaptive capacity | Distance to a perennial source or storage | 0.10 |

Classes are Low 0–24, Moderate 25–49, High 50–74 and Critical 75–100. Weights auto-normalise and are shared across the province. Changing them recomputes classes, priority ranking, alerts, reports and the public dashboard.

Anomalies compare each month with the same calendar month across the record. Severe is beyond 1.5 standard deviations, Elevated beyond 1.0 and Watch beyond 0.75. The drought outlook projects SPI-3 three months ahead with a widening band and reports its backtest error.

## Known deviations

- React 19 is used; the design reference names React 18.
- Tailwind CSS 4 is used with the Vite plugin.
- The coss ui and KokonutUI registries are not installed. Equivalent primitives are hand-built against the design tokens, without cards or decorative borders.
- Marker clustering is not used; the assessment has at most about 40 map markers.
- Land-cover statistics come from a derived seed table that covers two epochs. The class map is drawn from the sub-watershed geometry rather than an additional imagery layer.
- The collaboration and delivery records are local to this workspace. There is no remote server, object storage or external model service.

## Attribution

Sentinel-2 L2A · CHIRPS · Open-Meteo and Open-Meteo Marine · ERA5-Land · Copernicus DEM · SoilGrids · ESA WorldCover · JRC Global Surface Water · PSA barangay boundaries · WorldPop · NOAA Oceanic Niño Index · OpenStreetMap contributors · Esri World Imagery and Canvas basemaps.

## Verification performed

- `bun run build` completed: TypeScript check and Vite production bundle both passed.
- The development server answered on `127.0.0.1:5173`.
- In the browser: the public dashboard rendered computed figures and advisories; the seeded analyst signed in and reached `/app`; the DENR map workspace rendered the layer rail, legend, scrubber and weights control with no console exceptions.
- Not every route and interaction was exercised. Workflow actions such as publishing a report, approving a plan and creating a project were not clicked through end to end.
