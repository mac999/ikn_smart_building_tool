// Calculation engine — mirrors the Excel assessment tool cell by cell (same version as catalog.js).
// UMD module: usable in the browser (window.KPIEngine) and in Node (require).
//
// Excel cell                                   here
//   score  =IF(OR(excluded,stage),"N/A",IF(count=0,"",IF(no events,"N/A",IFERROR(ROUND(MIN(100,MAX(0,expr)),1),0))))
//   status (column E), check string (column G), helper columns H/I/J/L/M   -> kpi result fields
//   domain K1..K4, B2, D3 and the Overview sheet                           -> domains[], overall fields
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.KPIEngine = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---- Excel-compatible helpers ---------------------------------------------
  function XlError(code) { this.code = code; }

  var X = {
    // Division: Excel raises #DIV/0!, JavaScript would silently give Infinity.
    div: function (a, b) { if (b === 0) throw new XlError('#DIV/0!'); return a / b; },
    pow: function (a, b) {
      if (a === 0 && b === 0) throw new XlError('#NUM!');
      var p = Math.pow(a, b);
      if (!isFinite(p)) throw new XlError('#NUM!');
      return p;
    },
    // COUNT: number of numeric cells (blank inputs are null).
    count: function () {
      var n = 0;
      for (var i = 0; i < arguments.length; i++) if (typeof arguments[i] === 'number') n++;
      return n;
    }
  };

  // Excel ROUND: half away from zero on the 15-significant-digit value
  // (so 87.45 stored as 87.4499999999999 still rounds to 87.5, as in Excel).
  function xlRound(x, digits) {
    if (!isFinite(x)) throw new XlError('#NUM!');
    var f = Math.pow(10, digits);
    var y = Number((Math.abs(x) * f).toPrecision(15));
    var r = Math.round(y) / f;
    return x < 0 ? -r : r;
  }

  // Excel TRIM: strip leading/trailing spaces and collapse inner runs of spaces.
  function xlTrim(s) { return s.replace(/ +/g, ' ').replace(/^ | $/g, ''); }

  function isNum(x) { return typeof x === 'number' && isFinite(x); }

  // Input cell value: number, or null when blank / not numeric.
  function toRaw(x) {
    if (x === null || x === undefined || x === '') return null;
    var n = typeof x === 'number' ? x : Number(x);
    return isFinite(n) ? n : null;
  }

  function fill(tpl, map) {
    return tpl.replace(/\{(\w*)\}/g, function (m, k) { return map[k] !== undefined ? map[k] : m; });
  }

  // Settings as the numbers Excel would read (blank -> 0).
  function normSettings(catalog, settings) {
    var d = catalog.DEFAULT_SETTINGS, s = settings || {};
    function n(key) { var r = toRaw(s[key] !== undefined ? s[key] : d[key]); return r === null ? 0 : r; }
    var bgc = s.bgcMandatory !== undefined ? s.bgcMandatory : d.bgcMandatory;
    return {
      area: n('area'), occupants: n('occupants'), parkingBays: n('parkingBays'),
      mandatoryWeight: n('mandatoryWeight'), recommendedWeight: n('recommendedWeight'),
      utamaThreshold: n('utamaThreshold'), madyaThreshold: n('madyaThreshold'), pratamaThreshold: n('pratamaThreshold'),
      stage: n('stage'),
      bgcMandatory: bgc === true || bgc === 'Yes' || bgc === '예' || bgc === 'true'
    };
  }

  // Short grade name for a 0-100 value (Overview D7 / F7).
  function gradeCode(x, S) {
    if (x >= S.utamaThreshold) return 'utama';
    if (x >= S.madyaThreshold) return 'madya';
    if (x >= S.pratamaThreshold) return 'pratama';
    return 'below';
  }
  var GRADE_NAME = { utama: 'Utama', madya: 'Madya', pratama: 'Pratama' };

  // ---- one KPI ---------------------------------------------------------------
  // done: results of the KPIs computed so far (links read earlier KPIs).
  function computeKpi(kpi, values, excludedFlag, S, T, lang, done) {
    var raw = {}, v = {};
    kpi.inputs.forEach(function (inp) {
      var x;
      if (inp.role === 'link') {            // "=cell": a blank source reads as 0
        var lk = inp.link;
        if (lk.kind === 'SET') x = S[lk.setting];
        else if (lk.kind === 'SELF') x = v[lk.key];
        else if (lk.key !== undefined) x = done[lk.kpi].v[lk.key];
        else x = done[lk.kpi].secondary[lk.sec].value;
        if (!isNum(x)) x = NaN;             // a failed [calc] cell would hand over text
      } else {
        x = toRaw(values[inp.key]);
      }
      raw[inp.key] = x;
      v[inp.key] = x === null ? 0 : x;
    });

    // [calc] rows: =IFERROR(ROUND(expr,2),"n/a")
    var secondary = kpi.secondary.map(function (sd) {
      var val = null;
      try { val = xlRound(sd.calc(v, raw, S, X), 2); } catch (e) { val = null; }
      return { label: sd.label[lang], unit: sd.unit[lang], value: val, text: val === null ? T.na_calc : String(val) };
    });

    var outStage = kpi.stage > S.stage;
    var count = kpi.measured.length
      ? X.count.apply(null, kpi.measured.map(function (k) { return raw[k]; }))
      : kpi.countLinks.filter(function (k) { return v[k] !== 0; }).length;
    var noEvents = false;
    if (kpi.naIf) { try { noEvents = !!kpi.naIf(v, raw, S, X); } catch (e) { noEvents = false; } }

    var score, state;
    if (excludedFlag) { score = 'N/A'; state = 'excluded'; }
    else if (outStage) { score = 'N/A'; state = 'stage'; }
    else if (count === 0) { score = ''; state = 'missing'; }
    else if (noEvents) { score = 'N/A'; state = 'noevent'; }
    else {
      state = 'scored';
      try { score = xlRound(Math.min(100, Math.max(0, kpi.score(v, raw, S, X))), 1); }
      catch (e) { score = 0; }                     // IFERROR(...,0)
    }

    // column G: concatenated check messages, TRIMmed
    var checkText = '';
    try {
      var parts = '';
      kpi.checks.forEach(function (c) { if (c.cond(v, raw, S, X)) parts += c.msg[lang]; });
      if (kpi.partial && count > 0 && count < kpi.measured.length) parts += T.w_partial;
      checkText = xlTrim(parts);
    } catch (e) { checkText = ''; }

    // column E
    var status;
    if (excludedFlag) status = T.s_excl;
    else if (outStage) status = fill(T.s_stage, { '': kpi.stage });
    else if (count === 0) status = T.s_miss;
    else if (noEvents) status = T.s_event;
    else if (checkText.length > 0) status = checkText;
    else if (score === 0) status = T.s_zero;
    else status = kpi.bgc ? T.s_bgc : T.s_ok;

    var weightIfScored = kpi.mandatory && S.bgcMandatory ? S.mandatoryWeight : S.recommendedWeight;
    var scored = isNum(score);
    var applicable = !excludedFlag && !outStage;
    return {
      id: kpi.id, domain: kpi.domain, name: kpi.name[lang], mandatory: kpi.mandatory, type: kpi.type, stage: kpi.stage, bgc: kpi.bgc,
      score: scored ? score : null,            // number or null
      scoreText: scored ? score.toFixed(1) : score,   // "89.7" | "N/A" | ""
      state: state,                            // scored | missing | excluded | stage | noevent
      status: status,
      warn: status.indexOf('⚠') >= 0 ? 1 : 0,                                  // J
      weight: kpi.bgc ? 0 : (scored ? weightIfScored : 0),                          // I
      nominalWeight: weightIfScored,
      missing: applicable && count === 0 ? 1 : 0,                                   // L
      excluded: !applicable ? 1 : (!kpi.bgc && count > 0 && noEvents ? 1 : 0),      // M
      secondary: secondary,
      v: v
    };
  }

  // ---- whole assessment ------------------------------------------------------
  // input: { settings, values: { kpiId: { key: number|null } }, excluded: { kpiId: true } }
  function compute(catalog, input, lang) {
    lang = catalog.TEXT[lang] ? lang : 'en';
    input = input || {};
    var T = catalog.TEXT[lang];
    var S = normSettings(catalog, input.settings);
    var values = input.values || {}, excluded = input.excluded || {};

    var kpis = {}, agg = {};
    catalog.DOMAINS.forEach(function (d) { agg[d.code] = { k1: 0, k2: 0, missing: 0, excluded: 0, scored: 0, warnings: 0 }; });

    var bgcScore = null;
    catalog.KPIS.forEach(function (kpi) {
      var r = computeKpi(kpi, values[kpi.id] || {}, !!excluded[kpi.id], S, T, lang, kpis);
      kpis[kpi.id] = r;
      var a = agg[kpi.domain];
      if (kpi.bgc) bgcScore = r.score;                       // GOV-05: BGC grade only
      else if (r.score !== null) { a.k1 += r.score * r.weight; a.scored += 1; }   // SUMPRODUCT(H,I), COUNT(H)
      a.k2 += r.weight;
      a.missing += r.missing; a.excluded += r.excluded; a.warnings += r.warn;
    });

    var sumK1 = 0, sumK2 = 0;
    catalog.DOMAINS.forEach(function (d) { sumK1 += agg[d.code].k1; sumK2 += agg[d.code].k2; });

    function longGrade(code) { return { utama: T.g_u, madya: T.g_m, pratama: T.g_p, below: T.g_below }[code]; }

    var totals = { scored: 0, excluded: 0, missing: 0, warnings: 0, weightShare: sumK2 === 0 ? 0 : 100 };
    var domains = catalog.DOMAINS.map(function (d) {
      var a = agg[d.code];
      var score = a.k2 === 0 ? null : xlRound(a.k1 / a.k2, 1);
      var code = score === null ? 'none' : gradeCode(score, S);
      var grade = (score === null ? T.g_none : longGrade(code)) +
        (a.missing > 0 ? T.g_missing + a.missing + T.g_cnt : '');
      totals.scored += a.scored; totals.excluded += a.excluded; totals.missing += a.missing; totals.warnings += a.warnings;
      return {
        code: d.code, name: d.name[lang], color: d.color,
        score: score, scoreText: score === null ? '-' : score.toFixed(1),
        gradeCode: code, grade: grade,
        scored: a.scored, excluded: a.excluded, missing: a.missing, warnings: a.warnings,
        weightedSum: a.k1, weightSum: a.k2,
        weightShare: sumK2 === 0 ? 0 : xlRound(a.k2 / sumK2 * 100, 1),
        summary: fill(T.dom_d2, { scored: a.scored, excluded: a.excluded, missing: a.missing, warnings: a.warnings })
      };
    });

    // Overview: performance score / grade, BGC grade (GOV-05), meaning
    var overall = sumK2 === 0 ? null : xlRound(sumK1 / sumK2, 1);
    var gcode, grade;
    if (totals.missing > 0) { gcode = 'incomplete'; grade = T.g_incomplete; }
    else if (overall === null) { gcode = 'none'; grade = T.g_noapp; }
    else { gcode = gradeCode(overall, S); grade = gcode === 'below' ? T.g_below : GRADE_NAME[gcode]; }

    var bgcCode = bgcScore === null ? 'none' : gradeCode(bgcScore, S);
    var bgcGrade = bgcScore === null ? T.bgc_none : (bgcCode === 'below' ? T.bgc_below : GRADE_NAME[bgcCode]);
    var bgcText = bgcScore === null ? T.bgc_none : bgcGrade + '\n' + bgcScore.toFixed(1) + '%';

    var meaning;
    if (totals.missing > 0) meaning = fill(T.m_inc, { n: totals.missing });
    else if (overall === null) meaning = T.m_none;
    else meaning = { utama: T.m_u, madya: T.m_m, pratama: T.m_p, below: T.m_b }[gcode];

    return {
      lang: lang, version: catalog.VERSION,
      overall: overall, overallText: overall === null ? '-' : overall.toFixed(1),
      gradeCode: gcode, grade: grade,
      bgc: { score: bgcScore, gradeCode: bgcCode, grade: bgcGrade, text: bgcText },
      dual: T.bgc_lbl + bgcGrade + T.perf_lbl + grade,          // "BGC Utama / Performance Madya"
      meaning: meaning,
      domains: domains, totals: totals, kpis: kpis,
      totalWarnings: totals.warnings
    };
  }

  return { compute: compute, xlRound: xlRound, xlTrim: xlTrim, toRaw: toRaw, normSettings: normSettings };
}));
