// Express server: serves the static front-end and a small REST API for saving
// assessments. The server RE-COMPUTES scores from raw inputs using the same
// engine as the browser, so stored summaries are always trustworthy.
'use strict';

const path = require('path');
const express = require('express');

const db = require('./db');
const catalog = require('./public/js/catalog');
const engine = require('./public/js/engine');
const { DEFAULT_SETTINGS } = catalog;

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// --- helpers ---------------------------------------------------------------

// excluded KPIs arrive as an array of ids (or a { id: true } map)
function excludedMap(x) {
  const map = {};
  if (Array.isArray(x)) x.forEach((id) => { map[id] = true; });
  else if (x && typeof x === 'object') Object.keys(x).forEach((id) => { if (x[id]) map[id] = true; });
  return map;
}

// Recompute the result on the server from the submitted settings + values + exclusions.
function summarize(body, lang) {
  const input = {
    settings: Object.assign({}, DEFAULT_SETTINGS, body.settings || {}),
    values: body.values || {},
    excluded: excludedMap(body.excluded)
  };
  const result = engine.compute(catalog, input, lang === 'ko' ? 'ko' : 'en');
  return { input, result };
}

// What gets stored next to the raw inputs (list view, exports).
function record(name, body) {
  const { input, result } = summarize(body, 'en');
  return {
    name,
    buildingName: input.settings.buildingName,
    overall: result.overall,            // null when no KPI is scored
    grade: result.grade,                // Utama | Madya | Pratama | Below Grade | Incomplete | No applicable KPI
    bgcGrade: result.bgc.grade,
    bgcPct: result.bgc.score,
    stage: Number(input.settings.stage) || null,
    toolVersion: catalog.VERSION.version,
    payload: { toolVersion: catalog.VERSION.version, settings: input.settings, values: input.values, excluded: Object.keys(input.excluded) }
  };
}

function badRequest(res, msg) { return res.status(400).json({ error: msg }); }

// --- API -------------------------------------------------------------------

// Catalog metadata (handy for external clients; the browser loads catalog.js directly).
app.get('/api/catalog', (req, res) => {
  res.json({
    version: catalog.VERSION,
    domains: catalog.DOMAINS,
    defaultSettings: DEFAULT_SETTINGS,
    kpis: catalog.KPIS.map((k) => ({
      id: k.id, domain: k.domain, mandatory: k.mandatory, type: k.type, stage: k.stage, bgc: k.bgc,
      name: k.name, formula: k.formula,
      inputs: k.inputs.map((i) => ({ key: i.key, role: i.role, label: i.label, unit: i.unit, def: i.def, link: i.link }))
    }))
  });
});

// Compute without saving (stateless preview / API use). Body: { settings, values, excluded, lang }
app.post('/api/compute', (req, res) => {
  const body = req.body || {};
  res.json(summarize(body, body.lang).result);
});

app.get('/api/assessments', (req, res) => {
  res.json(db.list());
});

app.get('/api/assessments/:id', (req, res) => {
  const row = db.get(Number(req.params.id));
  if (!row) return res.status(404).json({ error: 'Not found' });
  res.json(row);
});

app.post('/api/assessments', (req, res) => {
  const body = req.body || {};
  if (!body.name || !String(body.name).trim()) return badRequest(res, 'name is required');
  res.status(201).json(db.create(record(String(body.name).trim(), body)));
});

// Update. The name is optional here: without one the saved name is kept.
app.put('/api/assessments/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.get(id);
  if (!existing) return res.status(404).json({ error: 'Not found' });
  const body = req.body || {};
  const name = body.name && String(body.name).trim() ? String(body.name).trim() : existing.name;
  res.json(db.update(id, record(name, body)));
});

app.delete('/api/assessments/:id', (req, res) => {
  const ok = db.remove(Number(req.params.id));
  if (!ok) return res.status(404).json({ error: 'Not found' });
  res.status(204).end();
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Indonesia Smart Building KPI web app (tool ${catalog.VERSION.version}) running at http://localhost:${PORT}`);
  });
}

module.exports = app;
