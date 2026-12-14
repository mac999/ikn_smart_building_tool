// SQLite persistence using Node's BUILT-IN SQLite (node:sqlite, Node >= 22.5).
// Zero external dependency, no native build step, the data lives in a single
// file next to the app. SQLite itself is one of the most battle-tested engines.
//
// Statements are prepared per call (not cached) because node:sqlite finalizes
// cached StatementSync objects across async/request boundaries. Preparing per
// call is reliable and, for this low-traffic tool, has no meaningful cost.
//
// To run on older Node, replace this file with a `better-sqlite3` implementation
// exposing the same methods, nothing else in the app changes.
'use strict';

const path = require('path');
const fs = require('fs');
const { DatabaseSync } = require('node:sqlite');

const DATA_DIR = path.join(__dirname, 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });
const DB_PATH = process.env.DB_PATH || path.join(DATA_DIR, 'assessments.db');

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL');
db.exec(`
  CREATE TABLE IF NOT EXISTS assessments (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          TEXT NOT NULL,
    building_name TEXT,
    overall       REAL,                   -- performance score; NULL when no KPI is scored
    grade         TEXT,                   -- performance grade
    payload       TEXT NOT NULL,          -- JSON: { toolVersion, settings, values, excluded }
    created_at    TEXT NOT NULL,
    updated_at    TEXT NOT NULL
  );
`);

const run = (sql, ...args) => db.prepare(sql).run(...args);
const get = (sql, ...args) => db.prepare(sql).get(...args);
const all = (sql, ...args) => db.prepare(sql).all(...args);
const nowIso = () => new Date().toISOString();

// Columns added with tool v3 (BGC grade shown next to the performance grade, stage, tool version).
// A database created by the v1 web app gets them here; its rows keep NULL in the new columns.
const V3_COLUMNS = [['bgc_grade', 'TEXT'], ['bgc_pct', 'REAL'], ['stage', 'INTEGER'], ['tool_version', 'TEXT']];
const existing = all('PRAGMA table_info(assessments)').map((c) => c.name);
V3_COLUMNS.forEach(([name, type]) => {
  if (!existing.includes(name)) db.exec(`ALTER TABLE assessments ADD COLUMN ${name} ${type}`);
});

function summary(row) {
  return {
    id: row.id, name: row.name, buildingName: row.building_name,
    overall: row.overall, grade: row.grade,
    bgcGrade: row.bgc_grade, bgcPct: row.bgc_pct, stage: row.stage, toolVersion: row.tool_version,
    updatedAt: row.updated_at
  };
}

function rowToRecord(row) {
  return Object.assign(summary(row), { payload: JSON.parse(row.payload), createdAt: row.created_at });
}

module.exports = {
  list() {
    return all(`SELECT id, name, building_name, overall, grade, bgc_grade, bgc_pct, stage, tool_version, updated_at
                FROM assessments ORDER BY updated_at DESC, id DESC`).map(summary);
  },

  get(id) {
    const row = get(`SELECT * FROM assessments WHERE id = ?`, id);
    return row ? rowToRecord(row) : null;
  },

  create({ name, buildingName, overall, grade, bgcGrade, bgcPct, stage, toolVersion, payload }) {
    const now = nowIso();
    const info = run(
      `INSERT INTO assessments (name, building_name, overall, grade, bgc_grade, bgc_pct, stage, tool_version, payload, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      name, buildingName || null, overall ?? null, grade || null, bgcGrade || null, bgcPct ?? null, stage ?? null,
      toolVersion || null, JSON.stringify(payload), now, now
    );
    return this.get(Number(info.lastInsertRowid));
  },

  update(id, { name, buildingName, overall, grade, bgcGrade, bgcPct, stage, toolVersion, payload }) {
    const info = run(
      `UPDATE assessments SET name = ?, building_name = ?, overall = ?, grade = ?, bgc_grade = ?, bgc_pct = ?,
       stage = ?, tool_version = ?, payload = ?, updated_at = ? WHERE id = ?`,
      name, buildingName || null, overall ?? null, grade || null, bgcGrade || null, bgcPct ?? null, stage ?? null,
      toolVersion || null, JSON.stringify(payload), nowIso(), id
    );
    return info.changes ? this.get(id) : null;
  },

  remove(id) {
    return run(`DELETE FROM assessments WHERE id = ?`, id).changes > 0;
  },

  close() { db.close(); }
};
