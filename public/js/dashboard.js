// KPI dashboards — the screens designed in the report (overview -> domain -> KPI, KPI templates T1~T4),
// drawn live from the engine result. Measures of each KPI come from dashspec.js (gen_dashboards.py).
// UMD module: the measure calculation also runs in Node for the tests (KPIDash.measures).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.KPIDash = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---- texts ---------------------------------------------------------------
  var TX = {
    ko: {
      dash: '대시보드', print: '인쇄', lvl: ['종합', '도메인', 'KPI'],
      ovTitle: '종합 대시보드', dmTitle: '도메인 대시보드', kpTitle: 'KPI 대시보드',
      vars: '변수', building: '건물', period: '평가연도', domain: '도메인', kpi: 'KPI', level: '화면 {n} / 3',
      rowScorecard: '점수 요약', rowDomains: '도메인 (누르면 도메인 대시보드)', rowTrendIssues: '추이와 확인 사항',
      perfScore: '성과 점수', perfGrade: '성과 등급', bgcGrade: 'BGC 등급 (GOV-05)', dual: '등급 병기',
      nScored: '{n}개 KPI 평가', complete: '평가 완료', missingN: '미입력 {n}개', bgcSub: '달성률 {p}%', bgcNone: 'GOV-05 미평가',
      dualSub: 'BGC / 성과',
      domScoreTitle: '도메인 점수 (0~100)', domTable: '도메인 요약', domCols: ['도메인', '평가', '제외', '미입력', '경고', '가중 %'],
      perfTrend: '기간별 성과 점수 (점)', issues: '확인 사항', issueCols: ['KPI', '구분', '내용'], sevWarn: '경고', sevInfo: '안내',
      issueBelow: '점수 {s} — Pratama 기준({p}) 미만', issueMissing: '실측값 미입력', issueBgc: 'BGC 등급용 — 성과 점수에 합산하지 않음',
      issueSummary: '미입력 {m} · 제외 {e} · 경고 {w}',
      rowDomScore: '도메인 점수 요약', domScore: '도메인 점수', wavg: '가중 평균', grade: '등급', kpis: 'KPI',
      scoredApplicable: '평가 / 적용', wshare: '가중치 비중', ofPerf: '성과 점수 중',
      rowKpiList: 'KPI 목록 (누르면 KPI 대시보드)', kpiTable: 'KPI 결과', kpiCols: ['KPI', '이름', '구분', '단계', '상태', '점수', '가중치', '템플릿'],
      obl: { 'true': '의무', 'false': '권고' }, rowRank: '순위와 추이', rank: 'KPI 점수 순위 (점)', domTrend: '기간별 도메인 점수 (점)',
      rowScore: '점수', achievement: '달성점수', pts: '점', band: '{g} 구간', status: '상태', weight: '가중치',
      checkResult: '점검 결과', ok: '정상', warnN: '경고 {n}', fieldsLine: '항목 {f}개 · 미입력 {m} · 경고 {w}',
      measuresCnt: '측정지표', items: '개', mainMeasure: '주 지표: {m}', subScores: '가중 세부 점수', scaleBased: '척도 기반',
      events: '사건 수 (분모)', cases: '건', eventsSub: '0건이면 그 지표 제외 (원칙 ⑫)', downtime: '장애시간', ofTotal: '전체 {t} {u}',
      respondents: '응답자 수', persons: '명', scaleMax: '척도 만점 {s}',
      formula: '계산식',
      rowMeasures: { T1: '측정지표 (비율, %)', T2: '목표 대비 실적 (원래 단위)', T3: '시간·가용성 측정지표', T4: '세부 점수와 지수' },
      contribution: '가중 기여도 (점)', wsum: '가중 합계 = {c}  (도구 점수 {s})',
      rowInputs: '입력과 추이', inputTable: '입력 항목', inputCols: ['항목', '값', '단위', '구분'],
      roles: { measured: '실측 입력', param: '기준·목표', ref: '참고', link: '자동 연계', calc: '자동 계산' },
      kpiTrend: '기간별 달성점수 (점)', refsTitle: '참고와 연계', refOnly: '참고 입력 (점수 미반영)', linked: '자동 연계', roleCount: '입력 구분',
      st: { scored: '평가됨', missing: '미입력', excluded: '제외', stage: '단계 밖', noevent: '해당 없음' },
      stSub: '{stage}단계 · {type}',
      trendNone: '같은 건물의 다른 평가연도 평가를 저장하면 기간별 추이가 표시됩니다.', now: '현재',
      targetSub: '목표 {t}% ({dir}) · 달성 {a}%', targetSub2: '목표 {t}% · 달성 {a}%', higher: '높을수록 우수', lower: '낮을수록 우수',
      legendTarget: '| = 목표 · {dir} · 달성 {a}%', legendTime: '| = 목표 · 낮을수록 우수 · {n}건 · 달성 {a}%',
      actual: '실적', target: '목표', adj: '조정 가능', average: '평균', den0: '분모 0 → 제외 (원칙 ⑫)', ev0: '사건 0건 → 제외 (원칙 ⑫)',
      respSub: '응답자 {n}명', downSub: '장애 {d} / {t} {u}', compSub: '사고 {n} / 이벤트 {d}', accSub: '{e} / 실측 {a} {u}',
      riskTitle: '{l} (발생 가능성 × 영향도)', likelihood: '발생 가능성 (1~5)', impact: '영향도',
      accuracy: '정확도', recall: '재현율', accSub2: '(TP+TN) / 전체 = {a} / {b}', recSub: 'TP / (TP+FN) = {a} / {b}',
      checklistSub: '{g} / {t}점 → BGC 등급 {grade}', wIndex: '가중 지수 = {v}점',
      bgcAtt: 'BGC 달성률 (GOV-05)', bgcAttSub: 'BGC 등급 {g} · 성과 점수에 합산하지 않음', bgcWeight: 'BGC 인증용',
      notScoredMsg: '이 KPI는 지금 점수가 없습니다', below: '등급 미달', openDash: '대시보드'
    },
    en: {
      dash: 'Dashboard', print: 'Print', lvl: ['Overview', 'Domain', 'KPI'],
      ovTitle: 'Overview Dashboard', dmTitle: 'Domain Dashboard', kpTitle: 'KPI Dashboard',
      vars: 'Variables', building: 'building', period: 'period', domain: 'domain', kpi: 'kpi', level: 'level {n}',
      rowScorecard: 'Scorecard', rowDomains: 'Domains  (click -> Domain dashboard)', rowTrendIssues: 'Trend and issues',
      perfScore: 'Performance Score', perfGrade: 'Performance Grade', bgcGrade: 'BGC Grade (GOV-05)', dual: 'Dual grade',
      nScored: '{n} KPIs scored', complete: 'assessment complete', missingN: '{n} missing', bgcSub: '{p} % attainment', bgcNone: 'GOV-05 not scored',
      dualSub: 'BGC / Performance',
      domScoreTitle: 'Domain score (0~100)', domTable: 'Domain summary', domCols: ['Domain', 'Scored', 'Excl.', 'Miss.', 'Warn.', 'W %'],
      perfTrend: 'Performance score by period (pts)', issues: 'Issues', issueCols: ['KPI', 'Severity', 'Message'], sevWarn: 'warning', sevInfo: 'info',
      issueBelow: 'score {s} below Pratama band ({p})', issueMissing: 'no measured input', issueBgc: 'BGC grade only, not in score',
      issueSummary: '{m} missing · {e} excluded · {w} warnings',
      rowDomScore: 'Domain scorecard', domScore: 'Domain score', wavg: 'weighted average', grade: 'Grade', kpis: 'KPIs',
      scoredApplicable: 'scored / applicable', wshare: 'Weight share', ofPerf: 'of performance score',
      rowKpiList: 'KPI list  (click -> KPI dashboard T1~T4)', kpiTable: 'KPI results', kpiCols: ['KPI', 'Name', 'Obl.', 'Stage', 'Status', 'Score', 'W', 'Tpl'],
      obl: { 'true': 'M', 'false': 'R' }, rowRank: 'Ranking and trend', rank: 'KPI score ranking (pts)', domTrend: 'Domain score by period (pts)',
      rowScore: 'Score', achievement: 'Achievement Score', pts: 'pts', band: '{g} band', status: 'Status', weight: 'Weight',
      checkResult: 'Check result', ok: 'OK', warnN: '{n} warning(s)', fieldsLine: '{f} fields · {m} missing · {w} warnings',
      measuresCnt: 'Measures', items: 'items', mainMeasure: 'main: {m}', subScores: 'weighted sub-scores', scaleBased: 'scale-based',
      events: 'Events (denominator)', cases: 'cases', eventsSub: '0 events -> measure excluded (principle 12)', downtime: 'Downtime', ofTotal: 'of {t} {u}',
      respondents: 'Respondents', persons: 'persons', scaleMax: 'scale max {s}',
      formula: 'Formula',
      rowMeasures: { T1: 'Measures  (ratio, %)', T2: 'Target vs actual  (native unit)', T3: 'Time and availability measures', T4: 'Sub-scores and index' },
      contribution: 'Weighted contribution (pts)', wsum: 'weighted sum = {c}  (tool score {s})',
      rowInputs: 'Inputs and trend', inputTable: 'Input fields', inputCols: ['Field', 'Value', 'Unit', 'Role'],
      roles: { measured: 'measured', param: 'target', ref: 'reference', link: 'auto-linked', calc: 'calculated' },
      kpiTrend: 'Achievement score by period (pts)', refsTitle: 'References and links', refOnly: 'Reference only (not scored)', linked: 'Auto-linked', roleCount: 'Field roles',
      st: { scored: 'SCORED', missing: 'MISSING', excluded: 'EXCLUDED', stage: 'OUT OF STAGE', noevent: 'NOT APPLICABLE' },
      stSub: 'Stage {stage} · {type}',
      trendNone: 'Save assessments of the same building for other assessment years to see the trend by period.', now: 'now',
      targetSub: 'target {t} % ({dir}) · attainment {a} %', targetSub2: 'target {t} % · attainment {a} %', higher: 'higher is better', lower: 'lower is better',
      legendTarget: '| = target · {dir} · attainment {a} %', legendTime: '| = target · lower is better · {n} events · attainment {a} %',
      actual: 'Actual', target: 'Target', adj: 'adj.', average: 'Average', den0: 'denominator 0 -> excluded (principle 12)', ev0: '0 events -> excluded (principle 12)',
      respSub: '{n} respondents', downSub: 'downtime {d} / {t} {u}', compSub: 'incidents {n} / events {d}', accSub: '{e} vs actual {a} {u}',
      riskTitle: '{l} (likelihood x impact)', likelihood: 'Likelihood (1~5)', impact: 'Impact',
      accuracy: 'Accuracy', recall: 'Recall', accSub2: '(TP+TN) / all = {a} / {b}', recSub: 'TP / (TP+FN) = {a} / {b}',
      checklistSub: '{g} / {t} pts -> BGC grade {grade}', wIndex: 'weighted index = {v} pts',
      bgcAtt: 'BGC attainment (GOV-05)', bgcAttSub: 'BGC grade {g} · not in performance score', bgcWeight: 'certification only',
      notScoredMsg: 'This KPI has no score now', below: 'Below Grade', openDash: 'Dashboard'
    }
  };

  var COL = {
    head: '#1F3A5F', text: '#1A2B3C', muted: '#5B6B7C', light: '#93A1B0', grid: '#E2E8F0',
    bar: '#2B6CB0', bar2: '#63A4E6', track: '#E2E8F0',
    utama: '#2F855A', madya: '#D69E2E', pratama: '#DD6B20', below: '#C53030', na: '#E2E8F0'
  };
  var TINT = { utama: '#E8F3EC', madya: '#FBF3E3', pratama: '#FCEEE3', below: '#FBE9E9', none: '#F1F4F8' };

  function fill(tpl, map) { return String(tpl).replace(/\{(\w+)\}/g, function (m, k) { return map[k] !== undefined ? map[k] : m; }); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function isNum(x) { return typeof x === 'number' && isFinite(x); }

  // round half away from zero (Excel ROUND; the Python dashboards use ROUND_HALF_UP)
  function rhu(x, n) {
    var f = Math.pow(10, n), y = Number((Math.abs(x) * f).toPrecision(15));
    var r = Math.round(y) / f;
    return x < 0 ? -r : r;
  }
  // number format of the dashboard images (kpi_dashboards.py fmt)
  function fmt(v) {
    if (!isNum(v)) return '-';
    if (Math.abs(v) >= 1000) return rhu(v, 0).toLocaleString('en-US');
    if (Number.isInteger(v)) return String(v);
    if (Math.abs(v) >= 10) return rhu(v, 1).toFixed(1);
    if (Math.abs(v) >= 1) return rhu(v, 2).toFixed(2);
    var s = rhu(v, 3).toFixed(3);
    return s.charAt(s.length - 1) === '0' ? s.slice(0, -1) : s;
  }
  function wf(w) { return w < 1 ? String(Number(w.toFixed(2))) : '1.0'; }
  function f1(x) { return rhu(x, 1).toFixed(1); }
  function f0(x) { return rhu(x, 0).toFixed(0); }

  function gradeCode(v, S) {
    if (!isNum(v)) return 'none';
    return v >= S.utamaThreshold ? 'utama' : v >= S.madyaThreshold ? 'madya' : v >= S.pratamaThreshold ? 'pratama' : 'below';
  }
  function gradeName(code, tx) { return { utama: 'Utama', madya: 'Madya', pratama: 'Pratama', below: tx.below, none: '-' }[code]; }
  function gradeColor(v, S) { var c = gradeCode(v, S); return c === 'none' ? COL.na : COL[c]; }

  // ---- measure values ------------------------------------------------------
  var XD = { div: function (a, b) { if (b === 0) throw new Error('#DIV/0!'); return a / b; },
             pow: function (a, b) { var p = Math.pow(a, b); if (!isFinite(p)) throw new Error('#NUM!'); return p; },
             count: function () { return 0; } };

  // value of a field reference; [calc] values are recomputed unrounded (the tool rounds them only for display)
  function getter(kpi, r, S) {
    var cache = {};
    function sec(i) {
      if (!(i in cache)) {
        try { var x = kpi.secondary[i].calc(r.v, r.v, S, XD); cache[i] = isFinite(x) ? x : null; } catch (e) { cache[i] = null; }
      }
      return cache[i];
    }
    function get(ref) {
      if ('c' in ref) return ref.c;
      if ('sum' in ref) {
        var t = 0;
        for (var i = 0; i < ref.sum.length; i++) { var x = get(ref.sum[i]); if (x === null) return null; t += x; }
        return t;
      }
      if ('sec' in ref) return sec(ref.sec);
      var v = r.v[ref['in']];
      return isNum(v) ? v : 0;
    }
    function unit(ref, lang) {
      if ('c' in ref) return '';
      if ('sum' in ref) return unit(ref.sum[0], lang);
      if ('sec' in ref) return kpi.secondary[ref.sec].unit[lang];
      var inp = kpi.inputs.filter(function (i) { return i.key === ref['in']; })[0];
      return inp ? inp.unit[lang] : '';
    }
    return { get: get, unit: unit };
  }

  function naPanel(m, tx, lang, sub) {
    return { w: 6, type: 'stat', title: m.label[lang], badge: 'w ' + wf(m.w), value: 'N/A', vsize: 'md', sub: sub, tint: 'none' };
  }

  // One measure -> attainment (0..100 or null), panels, summary.  Same rules as kpi_dashboards.py measure_panels,
  // with guards for blank / zero inputs (the web form can hold any value).
  function measure(m, G, tx, lang, S) {
    var k = m.k, badge = 'w ' + wf(m.w), lab = m.label[lang], g = G.get, u = G.unit;
    var dirTxt = m.dir === 'lo' ? tx.lower : tx.higher;
    var n, d, r, att, t, a, b, mx;
    if (k === 'ratio' || k === 'comp' || k === 'points') {
      n = g(m.num); d = g(m.den);
      if (!d) return { att: null, value: null, panels: [naPanel(m, tx, lang, tx.den0)] };
      r = n / d * 100;
      if (k === 'comp') r = 100 - r;
      att = Math.min(r, 100);
      var sub = (fmt(n) + ' / ' + fmt(d) + ' ' + u(m.num, lang)).trim();
      if (k === 'comp') sub = fill(tx.compSub, { n: fmt(n), d: fmt(d) });
      return { att: att, value: r, panels: [{ w: 6, type: 'gauge', title: lab, badge: badge, value: Math.min(r, 100), vtext: fmt(r), unit: '%', sub: sub }] };
    }
    if (k === 'ratio_target') {
      n = g(m.num); d = g(m.den); t = g(m.target);
      r = d ? n / d * 100 : 0;
      att = m.dir === 'hi' ? (t ? Math.min(r / t, 1) : 1) * 100 : (r ? Math.min(t / r, 1) : 1) * 100;
      return { att: att, value: r, target: t, panels: [{ w: 6, type: 'gauge', title: lab, badge: badge, value: Math.min(Math.max(r, 0), 100), vtext: fmt(r), unit: '%',
        target: Math.min(t, 100), colorBy: att, sub: fill(tx.targetSub, { t: fmt(t), dir: dirTxt, a: f0(att) }) }] };
    }
    if (k === 'value_target') {
      a = g(m.actual); t = g(m.target);
      if (a === null) return { att: null, value: null, panels: [naPanel(m, tx, lang, '-')] };
      var un = u(m.actual, lang);
      att = m.dir === 'hi' ? (t ? Math.min(a / t, 1) : 1) * 100 : (a ? Math.min(t / a, 1) : 1) * 100;
      mx = Math.max(a, t) * 1.2 || 1;
      return { att: att, value: a, target: t, unit: un, panels: [{ w: 8, type: 'bargauge', title: lab + ' (' + un + ')', badge: badge, items: [
        { label: tx.actual, value: a, max: mx, text: fmt(a) + ' ' + un, target: t },
        { label: tx.target, value: t, max: mx, text: fmt(t) + ' (' + tx.adj + ')' }],
        legend: fill(tx.legendTarget, { dir: dirTxt, a: f0(att) }) }] };
    }
    if (k === 'reduction' || k === 'gain') {
      a = g(m.a); b = g(m.b); t = g(m.target);
      r = a ? (k === 'reduction' ? (a - b) / a : (b - a) / a) * 100 : 0;
      att = t ? Math.min(r / t, 1) * 100 : 0;
      return { att: att, value: r, target: t, panels: [{ w: 6, type: 'gauge', title: lab, badge: badge, value: Math.max(Math.min(r, 100), 0), vtext: fmt(r), unit: '%',
        target: Math.min(t, 100), colorBy: att, sub: fill(tx.targetSub2, { t: fmt(t), a: f0(att) }) }] };
    }
    if (k === 'time') {
      var tot = g(m.total), c = g(m.count); t = g(m.target);
      var ut = u(m.total, lang);
      if (!c) return { att: null, value: null, panels: [naPanel(m, tx, lang, tx.ev0)] };
      var avg = tot / c;
      att = avg ? Math.min(t / avg, 1) * 100 : 100;      // v4: time total 0 -> full marks
      mx = Math.max(avg, t) * 1.2 || 1;
      return { att: att, value: avg, target: t, unit: ut, panels: [{ w: 8, type: 'bargauge', title: lab + ' (' + ut + ')', badge: badge, items: [
        { label: tx.average, value: avg, max: mx, text: fmt(avg) + ' ' + ut, target: t },
        { label: tx.target, value: t, max: mx, text: fmt(t) + ' ' + ut }],
        legend: fill(tx.legendTime, { n: fmt(c), a: f0(att) }) }] };
    }
    if (k === 'avail') {
      var tt = g(m.total), dn = g(m.down);
      r = tt ? (tt - dn) / tt * 100 : 0;
      att = Math.max(Math.min(r, 100), 0);
      return { att: att, value: r, panels: [{ w: 6, type: 'gauge', title: lab, badge: badge, value: att, vtext: fmt(r), unit: '%',
        sub: fill(tx.downSub, { d: fmt(dn), t: fmt(tt), u: u(m.total, lang) }) }] };
    }
    if (k === 'scores') {
      var items = m.items.map(function (it) { return { label: it.label[lang], v: g(it.f), w: it.w }; });
      var ws = items.reduce(function (s, it) { return s + it.w; }, 0);
      var idx = items.reduce(function (s, it) { return s + it.v * it.w; }, 0) / ws;
      att = Math.min(idx, 100);
      return { att: att, value: idx, panels: [{ w: 9, type: 'bargauge', title: lab + ' (' + tx.pts + ')', badge: badge, graded: true,
        items: items.map(function (it) { return { label: it.label + '  x ' + wf(it.w), value: it.v, max: 100, text: fmt(it.v) }; }),
        legend: fill(tx.wIndex, { v: f1(idx) }) }] };
    }
    if (k === 'survey') {
      var st = g(m.total), sn = g(m.n), sc = g(m.scale);
      var savg = sn ? st / sn : 0;
      r = sc ? savg / sc * 100 : 0;
      att = Math.min(r, 100);
      return { att: att, value: r, panels: [{ w: 6, type: 'gauge', title: lab, badge: badge, value: Math.max(att, 0),
        vtext: rhu(savg, 2).toFixed(2) + ' / ' + fmt(sc), unit: '-> ' + f1(r) + ' %', sub: fill(tx.respSub, { n: fmt(sn) }) }] };
    }
    if (k === 'accuracy') {
      var e = g(m.est); a = g(m.actual);
      r = a ? (1 - Math.abs(e - a) / a) * 100 : 0;
      att = Math.min(r, 100);
      return { att: att, value: r, panels: [{ w: 6, type: 'gauge', title: lab, badge: badge, value: Math.max(att, 0), vtext: fmt(r), unit: '%',
        sub: fill(tx.accSub, { e: fmt(e), a: fmt(a), u: u(m.actual, lang) }) }] };
    }
    if (k === 'risk') {
      var L = g(m.likelihood), I = g(m.impact), MX = m.max ? g(m.max) : 25;
      var risk = L * I;
      var s = MX > 1 ? 100 - (risk - 1) / (MX - 1) * 100 : 0;
      return { att: s, value: risk, panels: [{ w: 6, type: 'heatmap', title: fill(tx.riskTitle, { l: lab }), badge: badge,
        mark: [Math.round(L), Math.round(I)], mtext: fmt(risk), xlabel: tx.likelihood, ylabel: tx.impact }] };
    }
    if (k === 'confusion') {
      var tp = g(m.tp), tn = g(m.tn), fp = g(m.fp), fn = g(m.fn);
      var all = tp + tn + fp + fn;
      var acc = all ? (tp + tn) / all * 100 : 0, rec = tp + fn ? tp / (tp + fn) * 100 : 0;
      return { att: (acc + rec) / 2, value: acc, panels: [
        { w: 6, type: 'gauge', title: tx.accuracy, badge: 'w 0.5', value: acc, vtext: fmt(acc), unit: '%', sub: fill(tx.accSub2, { a: fmt(tp + tn), b: fmt(all) }) },
        { w: 6, type: 'gauge', title: tx.recall, badge: 'w 0.5', value: rec, vtext: fmt(rec), unit: '%', sub: fill(tx.recSub, { a: fmt(tp), b: fmt(tp + fn) }) }] };
    }
    if (k === 'checklist') {
      var go = g(m.num), gt = g(m.den);
      if (!gt) return { att: null, value: null, panels: [naPanel(m, tx, lang, tx.den0)] };
      r = go / gt * 100;
      return { att: r, value: r, panels: [{ w: 8, type: 'gauge', title: lab, badge: 'BGC', value: Math.min(Math.max(r, 0), 100), vtext: fmt(r), unit: '%',
        sub: fill(tx.checklistSub, { g: fmt(go), t: fmt(gt), grade: gradeName(gradeCode(r, S), tx) }) }] };
    }
    throw new Error('unknown measure kind ' + k);
  }

  // All measures of a KPI: [{label, kind, weight, value, target, attainment, panels}], weighted sum
  function measures(cat, spec, kid, r, settings, lang, engine) {
    var kpi = cat.KPIS.filter(function (k) { return k.id === kid; })[0];
    var S = engine.normSettings(cat, settings);
    var tx = TX[lang] || TX.en;
    var G = getter(kpi, r, S);
    var list = spec.KPIS[kid].measures.map(function (m) {
      var res = measure(m, G, tx, lang, S);
      return { m: m, label: m.label[lang], kind: m.k, weight: m.w, value: res.value, target: res.target, unit: res.unit,
               attainment: res.att, panels: res.panels };
    });
    var valid = list.filter(function (x) { return isNum(x.attainment); });
    var ws = valid.reduce(function (s, x) { return s + x.weight; }, 0);
    var computed = ws ? valid.reduce(function (s, x) { return s + x.attainment * x.weight; }, 0) / ws : null;
    return { kpi: kpi, S: S, list: list, computed: computed, getter: G };
  }

  // ---- panels (HTML + inline SVG) --------------------------------------------
  function panel(p, body) {
    return '<div class="dp' + (p.click ? ' dp-click' : '') + '" style="--span:' + p.w + '"' + (p.click || '') + '>' +
      '<div class="dp-h"><span>' + esc(p.title) + '</span>' + (p.badge ? '<span class="dp-badge">' + esc(p.badge) + '</span>' : '') + '</div>' +
      '<div class="dp-b">' + body + '</div></div>';
  }

  function statBody(p) {
    var cls = 'dp-stat' + (p.tint ? ' tint-' + p.tint : '') + (p.vsize ? ' v-' + p.vsize : '');
    return '<div class="' + cls + '"' + (p.color ? ' style="color:' + p.color + '"' : '') + '><div class="dp-val">' + esc(p.value) +
      (p.unit ? '<span class="dp-unit">' + esc(p.unit) + '</span>' : '') + '</div></div>' +
      (p.sub ? '<div class="dp-sub">' + esc(p.sub) + '</div>' : '');
  }

  function pt(cx, cy, rad, t) { var a = Math.PI * (1 - t); return [cx + rad * Math.cos(a), cy - rad * Math.sin(a)]; }
  function arc(cx, cy, rad, t0, t1, color, width) {
    if (t1 - t0 <= 0.0005) return '';
    var p0 = pt(cx, cy, rad, t0), p1 = pt(cx, cy, rad, t1);
    return '<path d="M' + p0[0].toFixed(1) + ' ' + p0[1].toFixed(1) + ' A' + rad + ' ' + rad + ' 0 0 1 ' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1) +
      '" fill="none" stroke="' + color + '" stroke-width="' + width + '" />';
  }
  function gaugeBody(p, S) {
    var v = isNum(p.value) ? Math.max(0, Math.min(100, p.value)) : 0;
    var cx = 110, cy = 112, parts = [];
    var bands = [[0, S.pratamaThreshold, COL.below], [S.pratamaThreshold, S.madyaThreshold, COL.pratama],
                 [S.madyaThreshold, S.utamaThreshold, COL.madya], [S.utamaThreshold, 100, COL.utama]];
    bands.forEach(function (b) {
      var lo = Math.max(0, Math.min(100, b[0])), hi = Math.max(0, Math.min(100, b[1]));
      parts.push(arc(cx, cy, 92, lo / 100, hi / 100, b[2], 6));
    });
    parts.push(arc(cx, cy, 72, 0, 1, COL.track, 22));
    parts.push(arc(cx, cy, 72, 0, v / 100, gradeColor(isNum(p.colorBy) ? p.colorBy : v, S), 22));
    if (isNum(p.target)) {
      var tq = Math.max(0, Math.min(100, p.target)) / 100, a1 = pt(cx, cy, 56, tq), a2 = pt(cx, cy, 98, tq);
      parts.push('<line x1="' + a1[0].toFixed(1) + '" y1="' + a1[1].toFixed(1) + '" x2="' + a2[0].toFixed(1) + '" y2="' + a2[1].toFixed(1) +
        '" stroke="' + COL.text + '" stroke-width="3" />');
    }
    parts.push('<text x="' + cx + '" y="' + (cy - 8) + '" text-anchor="middle" class="g-val' + (String(p.vtext).length > 6 ? ' g-long' : '') + '">' + esc(p.vtext) + '</text>');
    parts.push('<text x="' + cx + '" y="' + (cy + 12) + '" text-anchor="middle" class="g-unit">' + esc(p.unit || '') + '</text>');
    return '<svg class="gauge" viewBox="0 0 220 128">' + parts.join('') + '</svg>' + (p.sub ? '<div class="dp-sub">' + esc(p.sub) + '</div>' : '');
  }

  function barBody(p, S) {
    var rows = p.items.map(function (it) {
      var max = it.max || 1;
      var w = isNum(it.value) ? Math.max(0, Math.min(1, it.value / max)) * 100 : 0;
      var color = p.graded ? gradeColor(it.value, S) : COL.bar2;
      var tgt = isNum(it.target) ? '<span class="bg-tgt" style="left:' + (Math.max(0, Math.min(1, it.target / max)) * 100).toFixed(1) + '%"></span>' : '';
      return '<div class="bg-row"' + (it.click || '') + '><span class="bg-lab" title="' + esc(it.label) + '">' + esc(it.label) + '</span>' +
        '<span class="bg-track"><span class="bg-fill" style="width:' + w.toFixed(1) + '%;background:' + color + '"></span>' + tgt + '</span>' +
        '<span class="bg-val">' + esc(it.text) + '</span></div>';
    }).join('');
    return '<div class="bg' + (p.wide ? ' bg-wide' : '') + '">' + rows + '</div>' + (p.legend ? '<div class="dp-sub left">' + esc(p.legend) + '</div>' : '');
  }

  function heatBody(p) {
    var n = 5, cell = 26, x0 = 34, y0 = 6, parts = [];
    for (var i = 1; i <= n; i++) {           // impact (rows, 5 at the top)
      for (var j = 1; j <= n; j++) {         // likelihood (columns)
        var risk = i * j, c = risk >= 15 ? '#E53E3E' : risk >= 8 ? '#ED8936' : risk >= 4 ? '#ECC94B' : '#68D391';
        var x = x0 + (j - 1) * cell, y = y0 + (n - i) * cell;
        var marked = p.mark[0] === j && p.mark[1] === i;
        parts.push('<rect x="' + x + '" y="' + y + '" width="' + (cell - 2) + '" height="' + (cell - 2) + '" rx="3" fill="' + c + '" opacity="' + (marked ? 1 : 0.45) + '"' +
          (marked ? ' stroke="#1A2B3C" stroke-width="2.5"' : '') + ' />');
        if (marked) parts.push('<text x="' + (x + cell / 2 - 1) + '" y="' + (y + cell / 2 + 4) + '" text-anchor="middle" class="hm-mark">' + esc(p.mtext) + '</text>');
      }
      parts.push('<text x="' + (x0 - 6) + '" y="' + (y0 + (n - i) * cell + cell / 2 + 3) + '" text-anchor="end" class="hm-ax">' + i + '</text>');
    }
    for (var k = 1; k <= n; k++) parts.push('<text x="' + (x0 + (k - 1) * cell + cell / 2 - 1) + '" y="' + (y0 + n * cell + 12) + '" text-anchor="middle" class="hm-ax">' + k + '</text>');
    parts.push('<text x="' + (x0 + n * cell / 2) + '" y="' + (y0 + n * cell + 26) + '" text-anchor="middle" class="hm-ax">' + esc(p.xlabel) + '</text>');
    parts.push('<text x="10" y="' + (y0 + n * cell / 2) + '" text-anchor="middle" class="hm-ax" transform="rotate(-90 10 ' + (y0 + n * cell / 2) + ')">' + esc(p.ylabel) + '</text>');
    return '<svg class="heat" viewBox="0 0 ' + (x0 + n * cell + 8) + ' ' + (y0 + n * cell + 32) + '">' + parts.join('') + '</svg>';
  }

  function seriesBody(p, tx) {
    if (!p.x || p.x.length < 2) return '<div class="dp-empty">' + esc(tx.trendNone) + '</div>';
    var W = 420, H = 170, L = 34, R = 12, T = 10, B = 26;
    var vals = [];
    p.series.forEach(function (s) { s.values.forEach(function (v) { if (isNum(v)) vals.push(v); }); });
    var ymin = p.ymin !== undefined ? p.ymin : 0, ymax = p.ymax !== undefined ? p.ymax : 100;
    function X(i) { return L + (W - L - R) * (p.x.length === 1 ? 0.5 : i / (p.x.length - 1)); }
    function Y(v) { return T + (H - T - B) * (1 - (Math.max(ymin, Math.min(ymax, v)) - ymin) / (ymax - ymin)); }
    var parts = [];
    for (var g = 0; g <= 4; g++) {
      var gv = ymin + (ymax - ymin) * g / 4, gy = Y(gv);
      parts.push('<line x1="' + L + '" y1="' + gy.toFixed(1) + '" x2="' + (W - R) + '" y2="' + gy.toFixed(1) + '" stroke="' + COL.grid + '" />');
      parts.push('<text x="' + (L - 6) + '" y="' + (gy + 3).toFixed(1) + '" text-anchor="end" class="ts-ax">' + fmt(gv) + '</text>');
    }
    p.x.forEach(function (lab, i) { parts.push('<text x="' + X(i).toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle" class="ts-ax">' + esc(lab) + '</text>'); });
    var colors = [COL.bar, COL.utama, COL.madya, '#805AD5'];
    p.series.forEach(function (s, si) {
      var pts = [];
      s.values.forEach(function (v, i) { if (isNum(v)) pts.push([X(i), Y(v), v]); });
      if (pts.length > 1) parts.push('<polyline points="' + pts.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' ') +
        '" fill="none" stroke="' + colors[si % 4] + '" stroke-width="2.5" />');
      pts.forEach(function (q) {
        parts.push('<circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="4" fill="' + colors[si % 4] + '"><title>' + esc(s.name + ' ' + fmt(q[2])) + '</title></circle>');
      });
    });
    var legend = p.series.map(function (s, si) { return '<span><i style="background:' + colors[si % 4] + '"></i>' + esc(s.name) + '</span>'; }).join('');
    return '<svg class="ts" viewBox="0 0 ' + W + ' ' + H + '">' + parts.join('') + '</svg><div class="ts-legend">' + legend + '</div>';
  }

  function tableBody(p) {
    var head = '<tr>' + p.cols.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') + '</tr>';
    var rows = p.rows.map(function (r) {
      return '<tr' + (r.click || '') + '>' + r.cells.map(function (c) { return '<td>' + (c && c.html !== undefined ? c.html : esc(c)) + '</td>'; }).join('') + '</tr>';
    }).join('');
    return '<div class="dt-wrap"><table class="dt"><thead>' + head + '</thead><tbody>' + rows + '</tbody></table></div>';
  }

  function textBody(p) {
    return '<div class="dp-text">' + p.lines.map(function (ln) {
      if (ln.charAt(0) === '!') return '<span class="dp-formula">' + esc(ln.slice(1)) + '</span>';
      return ln.charAt(0) === '*' ? '<b>' + esc(ln.slice(1)) + '</b>' : '<span>' + esc(ln) + '</span>';
    }).join('') + '</div>';
  }

  function renderPanel(p, S, tx) {
    var body;
    if (p.type === 'stat') body = statBody(p);
    else if (p.type === 'gauge') body = gaugeBody(p, S);
    else if (p.type === 'bargauge') body = barBody(p, S);
    else if (p.type === 'heatmap') body = heatBody(p);
    else if (p.type === 'timeseries') body = seriesBody(p, tx);
    else if (p.type === 'table') body = tableBody(p);
    else body = textBody(p);
    return panel(p, body);
  }

  function rowHtml(name, panels, S, tx) {
    return '<section class="drow"><h3 class="drow-t">▾ ' + esc(name) + '</h3><div class="dgrid">' +
      panels.map(function (p) { return renderPanel(p, S, tx); }).join('') + '</div></section>';
  }

  function frame(title, level, chips, rows, sub, tx) {
    return '<div class="dash"><div class="dash-head"><h2>' + esc(title) + '</h2><span>' + esc(sub || fill(tx.level, { n: level })) + '</span></div>' +
      '<div class="dash-vars"><b>' + esc(tx.vars) + '</b>' + chips.join('') + '</div>' + rows.join('') + '</div>';
  }
  function chip(name, value) { return '<span class="dchip">$' + esc(name) + ' = ' + esc(value) + '</span>'; }

  // ---- trend helpers -------------------------------------------------------
  // hist: [{ label: '2025', result: engine result }] sorted by period (the current state included)
  function trendPanel(w, title, hist, pick, name, tx) {
    var xs = [], vals = [];
    (hist || []).forEach(function (h) { xs.push(h.label); vals.push(pick(h.result)); });
    var ok = vals.filter(isNum).length >= 2;
    return { w: w, type: 'timeseries', title: title, x: ok ? xs : [], ymin: 0, ymax: 100, series: [{ name: name, values: vals }] };
  }

  // ---- level 1: overview -----------------------------------------------------
  function renderOverview(ctx) {
    var R = ctx.result, S = ctx.S, tx = TX[ctx.lang], t = ctx.T;
    var tot = R.totals;
    var gsub = R.gradeCode === 'incomplete' ? fill(tx.missingN, { n: tot.missing })
      : (isNum(R.overall) ? '≥ ' + (R.gradeCode === 'utama' ? S.utamaThreshold : R.gradeCode === 'madya' ? S.madyaThreshold : R.gradeCode === 'pratama' ? S.pratamaThreshold : 0) + ' · ' + tx.complete : '');
    var row1 = [
      { w: 6, type: 'stat', title: tx.perfScore, value: R.overallText, unit: isNum(R.overall) ? tx.pts : '', sub: fill(tx.nScored, { n: tot.scored }), tint: gradeCode(R.overall, S), vsize: 'xl', color: isNum(R.overall) ? gradeColor(R.overall, S) : null },
      { w: 6, type: 'stat', title: tx.perfGrade, value: R.grade, vsize: 'md', sub: gsub },
      { w: 6, type: 'stat', title: tx.bgcGrade, value: R.bgc.grade, vsize: 'md', sub: isNum(R.bgc.score) ? fill(tx.bgcSub, { p: R.bgc.score.toFixed(1) }) : tx.bgcNone },
      { w: 6, type: 'stat', title: tx.dual, value: R.bgc.grade + ' / ' + R.grade, vsize: 'sm', sub: tx.dualSub }
    ];
    var row2 = [
      { w: 11, type: 'bargauge', title: tx.domScoreTitle, graded: true, items: R.domains.map(function (d) {
        return { label: d.code + ' ' + d.name, value: d.score, max: 100, text: d.scoreText, click: ' data-dash-domain="' + d.code + '"' };
      }) },
      { w: 13, type: 'table', title: tx.domTable, cols: tx.domCols, rows: R.domains.map(function (d) {
        return { click: ' data-dash-domain="' + d.code + '"', cells: [d.code + ' ' + d.name, d.scored, d.excluded, d.missing, d.warnings, d.weightShare.toFixed(1)] };
      }) }
    ];
    // issues
    var issues = [];
    ctx.cat.KPIS.forEach(function (k) {
      var r = R.kpis[k.id];
      if (r.warn) issues.push([k.id, tx.sevWarn, r.status]);
      else if (r.state === 'missing') issues.push([k.id, tx.sevWarn, tx.issueMissing]);
      else if (isNum(r.score) && !k.bgc && r.score < S.pratamaThreshold) issues.push([k.id, tx.sevWarn, fill(tx.issueBelow, { s: r.score.toFixed(1), p: S.pratamaThreshold })]);
    });
    ctx.cat.KPIS.forEach(function (k) {
      var r = R.kpis[k.id];
      if (r.state === 'noevent') issues.push([k.id, tx.sevInfo, r.status]);
    });
    issues.push(['GOV-05', tx.sevInfo, tx.issueBgc]);
    issues.push(['-', tx.sevInfo, fill(tx.issueSummary, { m: tot.missing, e: tot.excluded, w: tot.warnings })]);
    var row3 = [
      trendPanel(11, tx.perfTrend, ctx.hist, function (r) { return r.overall; }, tx.perfScore, tx),
      { w: 13, type: 'table', title: tx.issues, cols: tx.issueCols, rows: issues.map(function (i) {
        return { click: i[0].length === 6 ? ' data-dash-kpi="' + i[0] + '"' : '', cells: [i[0], { html: '<span class="sev sev-' + (i[1] === tx.sevWarn ? 'w' : 'i') + '">' + esc(i[1]) + '</span>' }, i[2]] };
      }) }
    ];
    return frame(tx.ovTitle, 1, [chip(tx.building, ctx.building), chip(tx.period, ctx.year)],
      [rowHtml(tx.rowScorecard, row1, S, tx), rowHtml(tx.rowDomains, row2, S, tx), rowHtml(tx.rowTrendIssues, row3, S, tx)], null, tx);
  }

  // ---- level 2: domain -------------------------------------------------------
  function renderDomain(ctx, code) {
    var R = ctx.result, S = ctx.S, tx = TX[ctx.lang], lang = ctx.lang;
    var d = R.domains.filter(function (x) { return x.code === code; })[0];
    var kpis = ctx.cat.KPIS.filter(function (k) { return k.domain === code; });
    var applicable = kpis.filter(function (k) { var r = R.kpis[k.id]; return !k.bgc && r.state !== 'excluded' && r.state !== 'stage'; }).length;
    var row1 = [
      { w: 6, type: 'stat', title: tx.domScore, value: d.scoreText, unit: isNum(d.score) ? tx.pts : '', sub: tx.wavg, tint: gradeCode(d.score, S), vsize: 'xl', color: isNum(d.score) ? gradeColor(d.score, S) : null },
      { w: 6, type: 'stat', title: tx.grade, value: isNum(d.score) ? gradeName(gradeCode(d.score, S), tx) : '-', vsize: 'md', sub: d.grade },
      { w: 6, type: 'stat', title: tx.kpis, value: d.scored + ' / ' + applicable, vsize: 'md', sub: tx.scoredApplicable },
      { w: 6, type: 'stat', title: tx.wshare, value: d.weightShare.toFixed(1), unit: '%', vsize: 'md', sub: tx.ofPerf }
    ];
    var rows = kpis.map(function (k) {
      var r = R.kpis[k.id];
      var sc = isNum(r.score) ? '<span class="sc-bar"><i style="width:' + Math.max(0, Math.min(100, r.score)) + '%;background:' + gradeColor(r.score, S) + '"></i></span><b>' + r.score.toFixed(1) + '</b>' : esc(r.scoreText || '—');
      return { click: ' data-dash-kpi="' + k.id + '"', cells: [k.id, k.name[lang], tx.obl[String(k.mandatory)], k.stage, tx.st[r.state], { html: sc },
        k.bgc ? '-' : Number(r.nominalWeight).toFixed(1), ctx.spec.KPIS[k.id].tpl] };
    });
    var ranked = kpis.filter(function (k) { return isNum(R.kpis[k.id].score) && !k.bgc; })
      .sort(function (a, b) { return R.kpis[b.id].score - R.kpis[a.id].score; });
    var row3 = [
      { w: 11, type: 'bargauge', title: tx.rank, graded: true, items: ranked.map(function (k) {
        var s = R.kpis[k.id].score;
        return { label: k.id, value: s, max: 100, text: fmt(s), click: ' data-dash-kpi="' + k.id + '"' };
      }) },
      trendPanel(13, tx.domTrend, ctx.hist, function (r) { var x = r.domains.filter(function (y) { return y.code === code; })[0]; return x ? x.score : null; }, code, tx)
    ];
    var sel = '<select class="dsel" data-dash-select="domain">' + R.domains.map(function (x) {
      return '<option value="' + x.code + '"' + (x.code === code ? ' selected' : '') + '>' + esc(x.code + ' ' + x.name) + '</option>';
    }).join('') + '</select>';
    return frame(tx.dmTitle, 2, [chip(tx.building, ctx.building), chip(tx.period, ctx.year), '<span class="dchip">$' + esc(tx.domain) + ' = ' + sel + '</span>'],
      [rowHtml(tx.rowDomScore, row1, S, tx),
       rowHtml(tx.rowKpiList, [{ w: 24, type: 'table', title: tx.kpiTable, cols: tx.kpiCols, rows: rows }], S, tx),
       rowHtml(tx.rowRank, row3, S, tx)], null, tx);
  }

  // ---- level 3: KPI (templates T1~T4) ----------------------------------------
  function cleanFormula(text) {
    return String(text).replace(/\s*\((?:new|신규)\)/g, '').replace(/\s{2,}/g, ' ').trim();
  }

  function renderKpi(ctx, kid) {
    var R = ctx.result, S = ctx.S, tx = TX[ctx.lang], lang = ctx.lang, t = ctx.T;
    var r = R.kpis[kid];
    var spec = ctx.spec.KPIS[kid], tpl = spec.tpl;
    var M = measures(ctx.cat, ctx.spec, kid, r, ctx.settings, lang, ctx.engine);
    var kpi = M.kpi, scored = r.state === 'scored';
    var typeName = t.type[kpi.type];

    // row 2: measure panels (only for a scored KPI; otherwise the status explains why)
    var panels = [];
    if (scored) {
      M.list.forEach(function (x) { panels = panels.concat(x.panels); });
      if (M.list.length >= 2) {
        panels.push({ w: 6, type: 'bargauge', title: tx.contribution, wide: true, items: M.list.map(function (x) {
          var a = isNum(x.attainment) ? x.attainment : 0;
          return { label: x.label + '  x ' + wf(x.weight), value: a * x.weight, max: x.weight * 100,
                   text: isNum(x.attainment) ? f1(a * x.weight) + ' / ' + f0(x.weight * 100) : 'N/A' };
        }), legend: fill(tx.wsum, { c: isNum(M.computed) ? f1(M.computed) : '-', s: r.scoreText }) });
      }
      if (panels.length > 4) panels = panels.slice(0, 4);
      var tot = panels.reduce(function (s, p) { return s + p.w; }, 0), acc = 0;
      panels.forEach(function (p, i) { p.w = i < panels.length - 1 ? Math.round(p.w * 24 / tot) : 24 - acc; acc += p.w; });
    } else {
      panels = [{ w: 24, type: 'stat', title: tx.notScoredMsg, value: tx.st[r.state], vsize: 'md', sub: r.status, tint: 'none' }];
    }

    // row 1
    var s1, status, weight;
    var stSub = fill(tx.stSub, { stage: kpi.stage, type: typeName });
    if (kpi.bgc) {
      var a0 = M.list[0].attainment;
      s1 = { w: 5, type: 'stat', title: tx.bgcAtt, value: isNum(r.score) ? fmt(r.score) : (r.scoreText || '—'), unit: isNum(r.score) ? '%' : '',
             sub: fill(tx.bgcAttSub, { g: gradeName(gradeCode(r.score, S), tx) }), tint: gradeCode(r.score, S), vsize: 'xl', color: isNum(r.score) ? gradeColor(r.score, S) : null };
      status = { w: 4, type: 'stat', title: tx.status, value: scored ? 'BGC' : tx.st[r.state], vsize: 'md', sub: stSub };
      weight = { w: 4, type: 'stat', title: tx.weight, value: '-', vsize: 'md', sub: tx.bgcWeight };
    } else {
      s1 = { w: 5, type: 'stat', title: tx.achievement, value: isNum(r.score) ? r.score.toFixed(1) : (r.scoreText || '—'), unit: isNum(r.score) ? tx.pts : '',
             sub: isNum(r.score) ? fill(tx.band, { g: gradeName(gradeCode(r.score, S), tx) }) : '', tint: gradeCode(r.score, S), vsize: 'xl', color: isNum(r.score) ? gradeColor(r.score, S) : null };
      status = { w: 4, type: 'stat', title: tx.status, value: tx.st[r.state], vsize: 'md', sub: stSub };
      weight = { w: 4, type: 'stat', title: tx.weight, value: Number(r.nominalWeight).toFixed(1), vsize: 'md', sub: t.mand[String(kpi.mandatory)] };
    }
    var nf = kpi.inputs.length + kpi.secondary.length;
    var nMiss = kpi.measured.filter(function (k) { var x = ctx.values[k]; return x === null || x === undefined || x === ''; }).length;
    var nWarn = (r.status.match(/⚠/g) || []).length;
    var s4, G = M.getter, ms = spec.measures;
    if (tpl === 'T1') {
      s4 = { w: 4, type: 'stat', title: tx.checkResult, value: nWarn ? fill(tx.warnN, { n: nWarn }) : (scored ? tx.ok : tx.st[r.state]), vsize: 'md',
             sub: fill(tx.fieldsLine, { f: nf, m: nMiss, w: nWarn }), color: nWarn ? COL.below : null };
    } else if (tpl === 'T2') {
      var first = M.list.filter(function (x) { return ['value_target', 'ratio_target', 'reduction', 'gain'].indexOf(x.kind) >= 0; })[0] || M.list[0];
      s4 = { w: 4, type: 'stat', title: tx.measuresCnt, value: String(ms.length), unit: tx.items, vsize: 'md', sub: fill(tx.mainMeasure, { m: first.label }) };
    } else if (tpl === 'T3') {
      var ev = ms.filter(function (m) { return m.k === 'time'; })[0];
      if (ev) s4 = { w: 4, type: 'stat', title: tx.events, value: fmt(G.get(ev.count)), unit: tx.cases, vsize: 'md', sub: tx.eventsSub };
      else {
        var av = ms.filter(function (m) { return m.k === 'avail'; })[0];
        s4 = { w: 4, type: 'stat', title: tx.downtime, value: fmt(G.get(av.down)), unit: G.unit(av.down, lang), vsize: 'md',
               sub: fill(tx.ofTotal, { t: fmt(G.get(av.total)), u: G.unit(av.total, lang) }) };
      }
    } else {
      var sv = ms.filter(function (m) { return m.k === 'survey'; })[0];
      if (sv) s4 = { w: 4, type: 'stat', title: tx.respondents, value: fmt(G.get(sv.n)), unit: tx.persons, vsize: 'md', sub: fill(tx.scaleMax, { s: fmt(G.get(sv.scale)) }) };
      else s4 = { w: 4, type: 'stat', title: tx.measuresCnt, value: String(ms.length), unit: tx.items, vsize: 'md',
                  sub: ms.some(function (m) { return m.k === 'scores'; }) ? tx.subScores : tx.scaleBased };
    }
    var formula = { w: 7, type: 'text', title: tx.formula, lines: ['!' + cleanFormula(kpi.formula[lang])] };
    if (!scored || r.warn) formula.lines.push(r.status);

    // row 3: inputs, trend, references
    var trows = kpi.inputs.map(function (inp) {
      var v = inp.role === 'link' ? r.v[inp.key] : ctx.values[inp.key];
      return { cells: [inp.label[lang], v === null || v === undefined || v === '' ? '—' : fmt(Number(v)), inp.unit[lang], tx.roles[inp.role]] };
    }).concat(r.secondary.map(function (s) { return { cells: [t.calc + ' ' + s.label, s.value === null ? s.text : fmt(s.value), s.unit, tx.roles.calc] }; }));
    var refs = kpi.inputs.filter(function (i) { return i.role === 'ref'; });
    var links = kpi.inputs.filter(function (i) { return i.role === 'link'; });
    var lines = [];
    if (refs.length) {
      lines.push('*' + tx.refOnly);
      refs.slice(0, 3).forEach(function (i) { var v = ctx.values[i.key]; lines.push(i.label[lang] + ': ' + (v === null || v === undefined ? '—' : fmt(Number(v))) + ' ' + i.unit[lang]); });
    }
    if (links.length) {
      lines.push('*' + tx.linked);
      links.slice(0, 3).forEach(function (i) { lines.push(i.label[lang] + ' ← ' + (i.source ? i.source[lang] : '')); });
    }
    if (!lines.length) {
      var cnt = {};
      kpi.inputs.forEach(function (i) { cnt[tx.roles[i.role]] = (cnt[tx.roles[i.role]] || 0) + 1; });
      if (kpi.secondary.length) cnt[tx.roles.calc] = kpi.secondary.length;
      lines = ['*' + tx.roleCount].concat(Object.keys(cnt).map(function (k) { return k + ': ' + cnt[k]; }));
    }
    var row3 = [
      { w: 10, type: 'table', title: tx.inputTable, cols: tx.inputCols, rows: trows },
      trendPanel(8, tx.kpiTrend, ctx.hist, function (res) { return res.kpis[kid] ? res.kpis[kid].score : null; }, tx.achievement, tx),
      { w: 6, type: 'text', title: tx.refsTitle, lines: lines.slice(0, 7) }
    ];

    var sel = '<select class="dsel" data-dash-select="kpi">' + ctx.cat.KPIS.map(function (k) {
      return '<option value="' + k.id + '"' + (k.id === kid ? ' selected' : '') + '>' + esc(k.id + ' ' + k.name[lang]) + '</option>';
    }).join('') + '</select>';
    var title = tx.kpTitle + ' · ' + tpl + ' ' + ctx.spec.TEMPLATES[tpl][lang];
    var sub = kid + ' ' + kpi.name[lang] + '  ·  ' + t.mand[String(kpi.mandatory)] + ' · ' + typeName + ' · ' + t.stage_tag.replace('{}', kpi.stage);
    return frame(title, 3, [chip(tx.building, ctx.building), chip(tx.period, ctx.year), '<span class="dchip">$' + esc(tx.kpi) + ' = ' + sel + '</span>'],
      [rowHtml(tx.rowScore, [s1, status, weight, s4, formula], S, tx),
       rowHtml(tx.rowMeasures[tpl], panels, S, tx),
       rowHtml(tx.rowInputs, row3, S, tx)], sub, tx);
  }

  // ---- entry ---------------------------------------------------------------
  // ctx: { cat, spec, engine, result, settings, values (inputs of the KPI for level 3), lang, T, hist, building, year }
  function render(ctx, nav) {
    ctx.S = ctx.engine.normSettings(ctx.cat, ctx.settings);
    var tx = TX[ctx.lang];
    var crumbs = ['<button class="crumb" data-dash-level="overview">' + esc(tx.lvl[0]) + '</button>'];
    var body;
    if (nav.level === 'kpi' && nav.kpi) {
      var dom = nav.kpi.slice(0, 3), dname = ctx.result.domains.filter(function (d) { return d.code === dom; })[0].name;
      crumbs.push('<button class="crumb" data-dash-domain="' + dom + '">' + esc(dname) + '</button>');
      crumbs.push('<span class="crumb cur">' + esc(nav.kpi) + '</span>');
      body = renderKpi(ctx, nav.kpi);
    } else if (nav.level === 'domain' && nav.domain) {
      var dn = ctx.result.domains.filter(function (d) { return d.code === nav.domain; })[0].name;
      crumbs.push('<span class="crumb cur">' + esc(dn) + '</span>');
      body = renderDomain(ctx, nav.domain);
    } else {
      crumbs[0] = '<span class="crumb cur">' + esc(tx.lvl[0]) + '</span>';
      body = renderOverview(ctx);
    }
    return '<div class="dash-nav"><div class="crumbs">' + crumbs.join('<span class="sep">›</span>') + '</div>' +
      '<button class="btn secondary" id="btnDashPrint">' + esc(tx.print) + '</button></div>' + body;
  }

  return { render: render, measures: measures, TX: TX, fmt: fmt };
}));
