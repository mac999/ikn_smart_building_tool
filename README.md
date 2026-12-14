# IKN Smart Building KPI tool

A deployable web version of the **Indonesia Smart Building KPI Score & Maturity Assessment**
tool (6 domains, 65 KPIs). It reproduces the Excel assessment tool **v4 (2026-10-05)** cell by cell:
enter measured values and get live achievement scores (0-100) per KPI, domain scores, the
**performance score and grade**, and the **BGC grade** (GOV-05) shown next to it, plus radar and
bar charts and the same check messages as Excel. The interface is available in **English and Korean**.

The **Dashboard** tab shows the KPI dashboards designed in the report (overview -> domain -> KPI, KPI templates
T1 ratio compliance · T2 target attainment · T3 time and availability · T4 index and survey), drawn live from the
current inputs. See [Dashboards](#dashboards).

Regulatory basis: PUPR No.10/2023 (BGC) · SE No.22/SE/M/2024 · GBCI Greenship · OIKN guideline.

**Live demo:** <https://indi-building-kpi-tool.fly.dev/> (Fly.io test deployment, see [Deploy](#deploy);
it runs the previous web app until this version is deployed).

## What the engine does (same rules as the Excel tool)

| Rule | Behaviour |
| --- | --- |
| Implementation stage (1 · 2 · 3) | KPIs beyond the selected stage are excluded automatically (22 / 50 / 65 KPIs). |
| Include in assessment | Each KPI can be set to *Exclude*; it leaves the score and the weight total. |
| Missing | An applicable KPI with no measured input is *Missing*; while any remain, the performance grade is *Incomplete*. |
| No denominator events | Fire / emergency / call / incident KPIs with zero events are dropped (principle ⑫). |
| Linked inputs | Blue fields are read from the settings or an earlier KPI (e.g. ENE-01 total energy -> ENE-02, 06, 08, 09). |
| Weights | Mandatory 1.5, recommended 1.0; if the building is not subject to mandatory BGC, all KPIs use the recommended weight. |
| Dual grade | Performance grade from the performance score (GOV-05 not included); BGC grade from GOV-05. |
| Checks | Division by zero, numerator > denominator, negative savings, partly blank inputs, counted as warnings. |
| Rounding | Excel `ROUND` (half away from zero on the 15-digit value). |

## Why these technologies

Chosen for **safety, wide adoption, and minimal dependencies** so it deploys anywhere with
no build step and no native compilation:

| Concern | Choice | Why |
| --- | --- | --- |
| Web server | **Express** | The most widely used, battle-tested Node web framework. |
| Database | **`node:sqlite`** (built into Node, usable without a flag from 22.13) | Real SQLite with **zero install** and no native build tools. Single file. |
| Charts | **Hand-rolled SVG** | No chart library dependency; works offline. |
| Front-end | **Vanilla JS** | No framework, no bundler, no build step; easy to read and maintain. |

Total runtime dependency: **`express`** only. Everything else ships with Node.

## Run

### With Node.js (full app: server-side save / load in SQLite)

Requires **Node.js 22.13 or later** (`node --version`). Node 22.5 to 22.12 also work if `--experimental-sqlite` is added to the `node` commands in `package.json`.

```bash
cd webapp
npm install          # installs express only
npm start            # http://localhost:3000
```

Configuration via environment variables: `PORT=8080 DB_PATH=/var/data/kpi.db npm start`

### Without Node.js (static mode)

The whole calculation runs in the browser, so any static file server is enough:

```bash
cd webapp
python -m http.server 3000 --bind 127.0.0.1 --directory public     # http://localhost:3000
```

In static mode saved assessments are kept in the browser (`localStorage`); use **Export JSON** to keep a file.

## Dashboards

Three levels, linked by clicks (and bookmarkable: `#dashboard`, `#dashboard/ENE`, `#dashboard/ENE-01`):

| Level | Panels |
|---|---|
| 1 Overview | performance score · performance grade · BGC grade · dual grade; domain scores (click -> domain); domain summary; performance score by period; issues (warnings, missing inputs, scores below Pratama) |
| 2 Domain | domain score · grade · KPIs scored / applicable · weight share; KPI results table (click -> KPI); KPI score ranking; domain score by period |
| 3 KPI | achievement score · status · weight · template-specific figure · formula; measure panels (gauge, target bar, risk matrix, ...) and the weighted contribution; input fields; score by period; references and links |

* The measures of each KPI (which inputs form each measure, how it is scored, which template applies) are the
  ones used for the report's dashboard images: `dashboard_measures.py` is a copy of `kpi_measures.py` of the
  dashboard screen program. `gen_dashboards.py` maps them to the input keys of the catalog -> `public/js/dashspec.js`.
* The achievement score shown is always the engine score (= Excel). The measure panels explain it; their weighted
  sum equals the tool score for the demo building.
* **Trend by period** uses saved assessments of the same building name (the latest save of each assessment year)
  plus the current inputs. With fewer than two years the panel says so (no sample data is drawn).
* **Print** prints the dashboard only (browser print / save as PDF).

## Test

```bash
npm test
```

1. **Engine vs Excel**: every scenario in `public/selftest/scenarios.js` (66 scenarios × Korean / English,
   about 78,000 values: KPI scores, check texts, helper columns, domain and overview values). The expected
   values are **Excel's own results**, produced by the Excel test scripts (`tests/02_make_scenarios.py`, not included in this repository).
2. Catalog integrity, stage roadmap (22 / 50 / 65), Excel-compatible rounding.
3. SQLite layer, including the in-place upgrade of a database created by the v1 web app.
4. REST API end to end.
5. **Dashboards**: the 113 measure values / targets / attainments of the demo building equal the values behind the
   report's KPI dashboard images (`public/selftest/dash_reference.js`), and
   every screen (overview, 6 domains, 65 KPIs) renders without error for all 66 scenarios × Korean / English.

The same engine and dashboard comparisons run in any browser at **`/selftest.html`** (no Node needed).

## Regenerate the KPI catalog

`public/js/catalog.js` is **generated** from the Excel generator's KPI definitions so formulas never drift:

```bash
python gen_catalog.py     # reads ../build_kpi_excel.py, ../build_kpi_excel_en.py, ../kpi_excel_core.py
```

Each Excel expression is parsed and translated to JavaScript (`{key}` -> input value, `/` -> a division that
raises on zero like `#DIV/0!`, `IF/AND/OR/COUNT/MIN/MAX/ABS`, `^`). After changing a KPI, rebuild the Excel files,
regenerate the catalog, then run `npm test`.

If a KPI's inputs change, also update `dashboard_measures.py` and run `python gen_dashboards.py` (it stops with an
error when a measure refers to an input that no longer exists).

## Project structure

```
webapp/
  server.js            Express server + REST API (recomputes results server-side)
  db.js                SQLite persistence (node:sqlite), swappable interface
  test.js              Tests (engine vs Excel, catalog, DB, REST API)
  gen_catalog.py       Generates public/js/catalog.js from the Excel generator's definitions
  dashboard_measures.py  Measures of each KPI for the dashboards (copy of the dashboard program's kpi_measures.py)
  gen_dashboards.py    Generates public/js/dashspec.js (measures mapped to the catalog's input keys)
  public/
    index.html
    selftest.html      Engine self-test page (engine vs Excel reference results)
    css/styles.css
    js/
      catalog.js       GENERATED: 6 domains, 65 KPIs, formulas, Korean + English texts
      engine.js        Scoring engine mirroring the Excel workbook (shared by browser + server)
      charts.js        SVG radar + bar charts
      dashspec.js      GENERATED: dashboard template (T1~T4) and measures of each KPI
      dashboard.js     Dashboards: overview / domain / KPI screens, measure calculation, SVG panels
      app.js           UI logic (views, live recompute, language switch, save/load, dashboard navigation)
    selftest/
      scenarios.js     GENERATED: Excel results per scenario (reference values)
      compare.js       Comparison used by selftest.html and test.js
      dash_reference.js  GENERATED: measure values of the report's dashboard images (demo building)
      dashcheck.js     Dashboard checks used by selftest.html and test.js
  data/                SQLite database file (created at runtime)
  Dockerfile  .dockerignore  fly.toml  deploy_fly.ps1  deploy_fly.bat  DEPLOY.md
```

`catalog.js` and `engine.js` are UMD modules: the browser loads them via `<script>`, and the
server `require()`s the same files, so client and server compute identically.

## Data format

```json
{
  "toolVersion": "v4",
  "settings": { "buildingName": "...", "area": 25000, "occupants": 1200, "year": 2026, "parkingBays": 500,
                "mandatoryWeight": 1.5, "recommendedWeight": 1.0,
                "utamaThreshold": 80, "madyaThreshold": 60, "pratamaThreshold": 40,
                "stage": 3, "bgcMandatory": true },
  "values":   { "GOV-01": { "a": 8, "b": 10, "c": 8600, "d": 8760, "e": 4700, "f": 5000 }, "...": {} },
  "excluded": ["LIV-06"]
}
```

A blank input is `null`. Linked inputs are not stored. Files saved with another tool version (the v1 web app, v3)
can still be loaded: values whose key still exists are kept, everything else is left empty and shows up as *Missing*.
The input keys did not change between v3 and v4, so a v3 file loads completely (a notice is shown).

## REST API

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/catalog` | Tool version, KPI catalog metadata, default settings |
| `POST` | `/api/compute` | Compute a result from `{ settings, values, excluded, lang }` without saving |
| `GET` | `/api/assessments` | List saved assessments (score, performance grade, BGC grade, stage) |
| `POST` | `/api/assessments` | Save (`name` required; the server recomputes the result) |
| `GET` | `/api/assessments/:id` | Load one (full settings + values + exclusions) |
| `PUT` | `/api/assessments/:id` | Update (`name` optional, kept when omitted) |
| `DELETE` | `/api/assessments/:id` | Delete |

The server always **recomputes** from the submitted raw inputs, so stored summaries are
trustworthy regardless of the client.

## Deploy

Full guide with a cost comparison of free/cheap cloud options: **[DEPLOY.md](DEPLOY.md)**.

### Fly.io: automated (persistent SQLite + one command)

From the `webapp/` folder (Windows PowerShell / double-click):

```powershell
./deploy_fly.bat                          # default app name + Singapore region
./deploy_fly.bat my-kpi-demo nrt          # custom app name + region (nrt = Tokyo)
```

The script installs the Fly CLI if missing, logs in (browser, one-time), creates the app and a
**persistent volume for the SQLite database**, then deploys a single machine and checks `/api/catalog`.
Re-running just redeploys. An existing database is upgraded in place on first start.

Prerequisites: a Fly.io account with a **payment card** added. `scale-to-zero` in `fly.toml` means an
idle test app costs almost nothing and wakes on the next request.

### Render: free, no credit card

Push this repo to GitHub, then in the Render dashboard: **New -> Blueprint** -> pick the repo
(`render.yaml` at the repository root, `rootDir: webapp`). Render's free plan has **no persistent disk**, so the SQLite file resets
on each redeploy/restart (fine for a demo/test).

### Self-hosting notes

- Run behind a reverse proxy (nginx / Caddy) for TLS; the app listens on `PORT`.
- The database is a single file at `DB_PATH` (default `data/assessments.db`); back it up by copying the file.
- Local container test: `docker build -t kpi-webapp . && docker run --rm -p 8080:8080 kpi-webapp`.
- Older Node without `node:sqlite`? Replace `db.js` with a `better-sqlite3` implementation
  exposing the same methods; no other file changes.

## License

MIT License. See [LICENSE](LICENSE).
