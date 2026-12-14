// Dashboard self-test (browser selftest.html and Node test.js).
//  (1) demo building: every measure value / target / attainment equals the value behind the report's KPI dashboard image
//  (2) demo building: the weighted sum of the measures is within 1.0 pt of the tool score (as for the report images)
//  (3) every scenario x language: the overview, the 6 domain and the 65 KPI dashboards render without error,
//      with no NaN / undefined / Infinity on the screen
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.KPIDashCheck = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function rhu(x, n) {
    var f = Math.pow(10, n), y = Number((Math.abs(x) * f).toPrecision(15));
    var r = Math.round(y) / f;
    return x < 0 ? -r : r;
  }
  function sameNum(e, a) {
    if (e === null || e === undefined) return a === null || a === undefined;
    return typeof a === 'number' && Math.abs(e - a) < 1e-9;
  }

  function run(cat, engine, dash, spec, fixture, reference) {
    var out = { ok: true, checks: 0, failures: [], measures: 0, maxDiff: 0, screens: 0 };
    function fail(where, e, a) { out.ok = false; out.failures.push({ where: where, expected: e, actual: a }); }

    // (1)(2) demo
    var demo = fixture.scenarios.filter(function (s) { return s.name === 'demo'; })[0];
    var ex = {}; demo.input.excluded.forEach(function (k) { ex[k] = true; });
    var res = engine.compute(cat, { settings: demo.input.settings, values: demo.input.values, excluded: ex }, 'en');
    cat.KPIS.forEach(function (kpi) {
      var M = dash.measures(cat, spec, kpi.id, res.kpis[kpi.id], demo.input.settings, 'en', engine);
      var ref = reference.kpis[kpi.id] || [];
      out.checks++;
      if (ref.length !== M.list.length) fail(kpi.id + ' measure count', ref.length, M.list.length);
      M.list.forEach(function (m, i) {
        var e = ref[i];
        if (!e) return;
        out.measures++;
        out.checks += 4;
        if (e.measure !== m.label) fail(kpi.id + ' #' + (i + 1) + ' name', e.measure, m.label);
        var v = m.value === null || m.value === undefined ? null : rhu(m.value, Math.abs(m.value) < 1 ? 3 : 2);
        if (!sameNum(e.value, v)) fail(kpi.id + ' ' + e.measure + ' value', e.value, v);
        var t = typeof m.target === 'number' ? m.target : null;
        if (!sameNum(e.target, t)) fail(kpi.id + ' ' + e.measure + ' target', e.target, t);
        var a = m.attainment === null || m.attainment === undefined ? null : rhu(m.attainment, 1);
        if (!sameNum(e.attainment, a)) fail(kpi.id + ' ' + e.measure + ' attainment', e.attainment, a);
      });
      var score = res.kpis[kpi.id].score;
      if (typeof score === 'number' && typeof M.computed === 'number') {
        out.checks++;
        var d = Math.abs(rhu(M.computed, 1) - score);
        out.maxDiff = Math.max(out.maxDiff, rhu(d, 1));
        if (d > 1.0 + 1e-9) fail(kpi.id + ' weighted sum vs tool score', score, rhu(M.computed, 1));
      }
    });

    // (3) every screen of every scenario renders cleanly
    var T = cat.TEXT;
    fixture.scenarios.forEach(function (sc) {
      var exs = {}; sc.input.excluded.forEach(function (k) { exs[k] = true; });
      ['ko', 'en'].forEach(function (lang) {
        var r = engine.compute(cat, { settings: sc.input.settings, values: sc.input.values, excluded: exs }, lang);
        var navs = [{ level: 'overview' }].concat(cat.DOMAINS.map(function (d) { return { level: 'domain', domain: d.code }; }))
          .concat(cat.KPIS.map(function (k) { return { level: 'kpi', kpi: k.id }; }));
        navs.forEach(function (nav) {
          var where = sc.name + ' [' + lang + '] ' + (nav.kpi || nav.domain || 'overview');
          out.checks++; out.screens++;
          try {
            var ctx = { cat: cat, spec: spec, engine: engine, result: r, settings: sc.input.settings, lang: lang, T: T[lang],
                        values: nav.kpi ? (sc.input.values[nav.kpi] || {}) : {},
                        hist: [{ label: '2025', result: r }, { label: '2026', result: r }], building: 'B', year: 2026 };
            var html = dash.render(ctx, nav);
            var bad = /NaN|undefined|Infinity|\[object Object\]/.exec(html.replace(/<[^>]*>/g, ' '));
            if (bad) fail(where, 'clean screen', bad[0]);
          } catch (err) { fail(where, 'renders', String(err && err.message || err)); }
        });
      });
    });
    out.failed = out.failures.length;
    return out;
  }

  return { run: run };
}));
