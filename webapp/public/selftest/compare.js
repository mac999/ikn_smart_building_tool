// Engine self-test: compares the engine's results with the Excel results stored in scenarios.js.
// Shared by the browser page (selftest.html) and the Node test (../../test.js).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.KPISelfTest = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function blank(x) { return x === null || x === undefined ? '' : x; }

  // Excel value vs engine value. Numbers: relative tolerance (sums of products differ in the last bits).
  function same(exp, act, tol) {
    exp = blank(exp); act = blank(act);
    if (typeof exp === 'number' && typeof act === 'number') {
      return Math.abs(exp - act) <= (tol || 1e-9) * Math.max(1, Math.abs(exp), Math.abs(act));
    }
    return exp === act;
  }

  // Compare one scenario in one language. Returns { checks, failures: [{ where, expected, actual }] }.
  function compareScenario(catalog, engine, sc, lang) {
    var exp = sc.expected[lang];
    var excluded = {};
    sc.input.excluded.forEach(function (id) { excluded[id] = true; });
    var res = engine.compute(catalog, { settings: sc.input.settings, values: sc.input.values, excluded: excluded }, lang);
    var fails = [], checks = 0;
    function chk(where, e, a, tol) {
      checks++;
      if (!same(e, a, tol)) fails.push({ where: where, expected: blank(e), actual: blank(a) });
    }

    catalog.KPIS.forEach(function (kpi) {
      var e = exp.kpis[kpi.id], r = res.kpis[kpi.id];
      chk(kpi.id + ' score', e.score, r.score !== null ? r.score : r.scoreText);
      chk(kpi.id + ' status', e.status, r.status);
      e.sec.forEach(function (x, i) { chk(kpi.id + ' calc' + (i + 1), x, r.secondary[i].value !== null ? r.secondary[i].value : r.secondary[i].text); });
      chk(kpi.id + ' H(score)', e.H, kpi.bgc ? '' : r.score);
      chk(kpi.id + ' I(weight)', e.I, r.weight);
      chk(kpi.id + ' J(warning)', e.J, r.warn);
      chk(kpi.id + ' L(missing)', e.L, r.missing);
      chk(kpi.id + ' M(excluded)', e.M, r.excluded);
    });

    res.domains.forEach(function (d, i) {
      var e = exp.domains[i];
      chk(d.code + ' domain score', e.score, d.score !== null ? d.score : '-');
      chk(d.code + ' domain summary', e.summary, d.summary);
      chk(d.code + ' domain grade', e.grade, d.grade);
      chk(d.code + ' K1', e.K1, d.weightedSum, 1e-6);
      chk(d.code + ' K2', e.K2, d.weightSum);
      chk(d.code + ' K3', e.K3, d.missing);
      chk(d.code + ' K4', e.K4, d.excluded);
      var row = exp.overview.rows[i];
      var act = [d.score !== null ? d.score : '-', d.grade, d.scored, d.excluded, d.missing, d.warnings, d.weightShare];
      row.forEach(function (x, j) { chk(d.code + ' overview col ' + 'CDEFGHI'.charAt(j), x, act[j]); });
    });

    var o = exp.overview, t = res.totals;
    chk('overall score', o.score, res.overall !== null ? res.overall : '-');
    chk('overall grade', o.grade, res.grade);
    chk('BGC grade', o.bgc, res.bgc.text);
    chk('meaning', o.meaning, res.dual + '\n' + res.meaning);
    var total = [res.overall !== null ? res.overall : '-', res.grade, t.scored, t.excluded, t.missing, t.warnings, t.weightShare];
    o.total.forEach(function (x, j) { chk('overview total col ' + 'CDEFGHI'.charAt(j), x, total[j]); });

    return { checks: checks, failures: fails, result: res };
  }

  function runAll(catalog, engine, fixture) {
    var out = { scenarios: [], checks: 0, failed: 0, tool: fixture.tool, generated: fixture.generated };
    fixture.scenarios.forEach(function (sc) {
      var row = { name: sc.name, desc: sc.desc, checks: 0, failures: [] };
      ['ko', 'en'].forEach(function (lang) {
        var r = compareScenario(catalog, engine, sc, lang);
        row.checks += r.checks;
        r.failures.forEach(function (f) { f.lang = lang; row.failures.push(f); });
        if (lang === 'ko') {
          row.overall = r.result.overallText; row.grade = r.result.grade; row.bgc = r.result.bgc.text.replace('\n', ' ');
        }
      });
      out.checks += row.checks; out.failed += row.failures.length;
      out.scenarios.push(row);
    });
    out.ok = out.failed === 0;
    return out;
  }

  return { runAll: runAll, compareScenario: compareScenario, same: same };
}));
