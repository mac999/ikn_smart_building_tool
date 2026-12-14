// Front-end app logic. Vanilla JS (no framework, no build step).
// Uses global KPICatalog, KPIEngine and Charts loaded before this script.
// Texts shared with the Excel tool come from KPICatalog.TEXT; texts that exist only in the web app are in UI below.
(function () {
  'use strict';

  var CAT = window.KPICatalog;
  var ENGINE = window.KPIEngine;
  var DASH = window.KPIDash, DSPEC = window.KPIDashSpec;
  var LS_LANG = 'kpi.lang', LS_SAVED = 'kpi.assessments';

  var UI = {
    en: {
      title: 'Indonesia Smart Building KPI', sub: 'Score & Maturity Assessment · 6 domains · 65 KPIs · tool {ver}',
      langBtn: '한국어', overview: 'Overview', settings: 'Settings', saved: 'Save / Load',
      perfLabel: 'Performance score', bgcLabel: 'BGC',
      kpis: ' KPIs', domainHint: 'Yellow = measured input, white = target / reference value (adjustable), grey = reference only (not scored), blue = auto-linked from another input. Leave a field empty when there is no data: an applicable KPI with no measured input counts as "Missing".',
      achievement: 'Achievement', pts: 'pts', weightOf: 'weight', notScored: 'not in the performance score', stageShort: 'Stage',
      tagMeasured: 'measured', tagParam: 'target', tagRef: 'reference', tagLink: 'linked',
      legend: ['≥ {u} Utama', '{m}–{u} Madya', '{p}–{m} Pratama', '< {p} Below Grade'],
      stageOpts: ['Stage 1 — 22 KPIs', 'Stage 2 — 50 KPIs', 'Stage 3 — all 65 KPIs'],
      saveTitle: 'Save / Load Assessment', namePh: 'Assessment name', saveNew: 'Save new', update: 'Update loaded (#{id})',
      exportJson: 'Export JSON', importJson: 'Import JSON', demo: 'Fill demo values', blank: 'Blank form', load: 'Load', del: 'Delete',
      loading: 'Loading saved assessments…', none: 'No saved assessments yet.',
      localMode: 'No server found — assessments are kept in this browser (localStorage). Use Export JSON to keep a file.',
      serverMode: 'Assessments are stored on the server (SQLite).',
      needName: 'Enter a name first', savedOk: 'Saved #{id}', updated: 'Updated #{id}', loaded: 'Loaded "{name}"', deleted: 'Deleted #{id}',
      imported: 'Imported JSON', badJson: 'Invalid JSON file', demoDone: 'Demo values filled', blankDone: 'Measured inputs cleared',
      confirmDel: 'Delete this saved assessment?', confirmDemo: 'Replace all inputs and settings with the demo values?',
      confirmBlank: 'Clear all measured inputs (targets and settings are kept)?',
      oldVersion: 'This file was saved with another tool version ({v}). KPIs whose definition changed are left empty — please review them.',
      footer: 'Based on PUPR No.10/2023 (BGC) · SE No.22/SE/M/2024 · GBCI Greenship · OIKN', selftest: 'Engine self-test',
      scoreNote: 'The web engine reproduces the Excel tool {ver}; see the engine self-test.'
    },
    ko: {
      title: '인도네시아 스마트빌딩 KPI', sub: '스코어 · 성숙도 평가 · 6개 도메인 · 65개 KPI · 도구 {ver}',
      langBtn: 'English', overview: '개요', settings: '설정', saved: '저장 / 불러오기',
      perfLabel: '성과 SCORE', bgcLabel: 'BGC',
      kpis: '개 KPI', domainHint: '노란색 = 실측 입력, 흰색 = 기준·목표값(조정 가능), 회색 = 참고 입력(점수 미반영), 파란색 = 다른 입력에서 자동 연계. 자료가 없으면 비워 두십시오. 적용 대상인데 실측값이 하나도 없는 KPI는 "미입력"으로 집계됩니다.',
      achievement: '달성점수', pts: '점', weightOf: '가중치', notScored: '성과 점수에 합산하지 않음', stageShort: '단계',
      tagMeasured: '실측', tagParam: '기준·목표', tagRef: '참고', tagLink: '연계',
      legend: ['≥ {u} Utama', '{m}~{u} Madya', '{p}~{m} Pratama', '< {p} 등급 미달'],
      stageOpts: ['1단계 — 22개 KPI', '2단계 — 누적 50개 KPI', '3단계 — 전체 65개 KPI'],
      saveTitle: '평가 저장 / 불러오기', namePh: '평가 이름', saveNew: '새로 저장', update: '불러온 평가 갱신 (#{id})',
      exportJson: 'JSON 내보내기', importJson: 'JSON 가져오기', demo: '데모 값 채우기', blank: '빈 양식', load: '불러오기', del: '삭제',
      loading: '저장된 평가를 불러오는 중…', none: '저장된 평가가 없습니다.',
      localMode: '서버가 없어 평가를 이 브라우저(localStorage)에 보관합니다. 파일로 남기려면 JSON 내보내기를 쓰십시오.',
      serverMode: '평가는 서버(SQLite)에 저장됩니다.',
      needName: '이름을 먼저 입력하십시오', savedOk: '저장 #{id}', updated: '갱신 #{id}', loaded: '"{name}" 불러옴', deleted: '삭제 #{id}',
      imported: 'JSON 가져옴', badJson: 'JSON 파일이 올바르지 않습니다', demoDone: '데모 값을 채웠습니다', blankDone: '실측 입력을 비웠습니다',
      confirmDel: '이 평가를 삭제할까요?', confirmDemo: '모든 입력과 설정을 데모 값으로 바꿀까요?',
      confirmBlank: '실측 입력을 모두 비울까요? (기준·목표값과 설정은 유지)',
      oldVersion: '다른 도구 버전({v})으로 저장한 파일입니다. 정의가 바뀐 KPI는 비워 두었으니 확인하십시오.',
      footer: 'PUPR No.10/2023(BGC) · SE No.22/SE/M/2024 · GBCI Greenship · OIKN 기반', selftest: '엔진 자체 검증',
      scoreNote: '웹 엔진은 Excel 평가도구 {ver}의 계산을 그대로 재현합니다(엔진 자체 검증 참조).'
    }
  };

  // ---- state ---------------------------------------------------------------
  var state = {
    lang: 'en',
    settings: {},
    values: {},              // { kpiId: { key: number|null } }  (linked inputs are not stored)
    excluded: {},            // { kpiId: true }
    activeView: 'overview',  // 'overview' | 'dashboard' | 'settings' | 'saved' | domain code
    dash: { level: 'overview', domain: null, kpi: null },   // dashboard drill-down
    history: null,           // saved assessments of this building for the trend panels: [{ year, payload }]
    currentId: null,         // id of a loaded saved assessment
    storeMode: null          // 'server' | 'local' (decided on first use)
  };
  try { if (localStorage.getItem(LS_LANG) === 'ko' || localStorage.getItem(LS_LANG) === 'en') state.lang = localStorage.getItem(LS_LANG); }
  catch (e) { /* storage unavailable */ }
  var qLang = /[?&]lang=(ko|en)(?:&|$)/.exec(location.search);
  if (qLang) state.lang = qLang[1];

  function T() { return CAT.TEXT[state.lang]; }
  function U() { return UI[state.lang]; }
  function fmt(tpl, map) { return tpl.replace(/\{(\w+)\}/g, function (m, k) { return map[k] !== undefined ? map[k] : m; }); }
  function verLabel() { return CAT.VERSION.version + ' (' + CAT.VERSION.date + ')'; }

  // Demo = the Excel demo workbook; blank = the Excel template (targets kept, measured / reference inputs empty).
  function buildValues(blank) {
    var all = {};
    CAT.KPIS.forEach(function (k) {
      var v = {};
      k.inputs.forEach(function (i) {
        if (i.role === 'link') return;
        v[i.key] = blank && i.role !== 'param' ? null : i.def;
      });
      all[k.id] = v;
    });
    return all;
  }
  function demoSettings() {
    var s = Object.assign({}, CAT.DEFAULT_SETTINGS);
    s.buildingName = CAT.SETTINGS_META[0].demoName[state.lang];
    return s;
  }
  state.settings = demoSettings();
  state.values = buildValues(false);

  // ---- helpers -------------------------------------------------------------
  var $ = function (sel) { return document.querySelector(sel); };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function scoreClass(v) {
    var s = ENGINE.normSettings(CAT, state.settings);
    if (v === null || v === undefined) return 's-none';
    return v >= s.utamaThreshold ? 's-good' : (v >= s.madyaThreshold ? 's-mid' : 's-low');
  }
  function domainMeta(code) { return CAT.DOMAINS.filter(function (d) { return d.code === code; })[0]; }
  function isDomainView() { return !!domainMeta(state.activeView); }
  function compute() {
    return ENGINE.compute(CAT, { settings: state.settings, values: state.values, excluded: state.excluded }, state.lang);
  }
  function statusClass(text) {
    var c = text.charAt(0);
    return c === '⚠' ? 'bad' : (c === '✔' ? 'ok' : (c === 'ℹ' ? 'info' : 'muted-badge'));
  }
  function showNum(x) {
    if (x === null || x === undefined) return '';
    return Math.abs(x) >= 1000 ? x.toLocaleString('en-US', { maximumFractionDigits: 2 }) : String(x);
  }

  // ---- top bar + tabs ------------------------------------------------------
  function renderChrome() {
    var u = U();
    document.documentElement.lang = state.lang;
    $('#appTitle').textContent = u.title;
    $('#appSub').textContent = fmt(u.sub, { ver: verLabel() });
    $('#langBtn').textContent = u.langBtn;
    $('#perfLabel').textContent = u.perfLabel;
    $('#bgcLabel').textContent = u.bgcLabel;
    $('#footBasis').textContent = u.footer;
    $('#selftestLink').textContent = u.selftest;
  }

  function renderTop(result) {
    $('#topScoreValue').textContent = result.overallText;
    $('#topGrade').textContent = result.grade;
    $('#topGrade').className = 'grade-badge g-' + result.gradeCode;
    $('#topBgc').textContent = result.bgc.text.replace('\n', ' ');
    $('#topBgc').className = 'grade-badge bgc g-' + result.bgc.gradeCode;
  }

  function renderTabs(result) {
    var u = U();
    var tabs = [['overview', u.overview, null], ['dashboard', DASH.TX[state.lang].dash, null]];
    result.domains.forEach(function (d) { tabs.push([d.code, d.name, d]); });
    tabs.push(['settings', u.settings, null]);
    tabs.push(['saved', u.saved, null]);
    $('#tabs').innerHTML = tabs.map(function (t) {
      var chip = '';
      if (t[2]) {
        chip = '<span class="tab-score ' + scoreClass(t[2].score) + '">' + (t[2].score === null ? '–' : t[2].score.toFixed(0)) + '</span>' +
          (t[2].missing ? '<span class="tab-miss" title="' + esc(T().ov_heads[5]) + '">' + t[2].missing + '</span>' : '');
      }
      return '<button class="tab' + (state.activeView === t[0] ? ' active' : '') + '" data-view="' + t[0] + '">' + esc(t[1]) + chip + '</button>';
    }).join('');
  }

  // ---- overview ------------------------------------------------------------
  function renderOverview(result) {
    var t = T(), u = U(), s = ENGINE.normSettings(CAT, state.settings);
    var rows = result.domains.map(function (d) {
      return '<tr>' +
        '<td class="left"><span class="dot" style="background:' + d.color + '"></span><b style="color:' + d.color + '">' + esc(d.name) + '</b></td>' +
        '<td class="' + scoreClass(d.score) + '"><b>' + d.scoreText + '</b></td>' +
        '<td>' + esc(d.grade) + '</td><td>' + d.scored + '</td><td>' + d.excluded + '</td>' +
        '<td>' + (d.missing ? '<span class="s-mid">' + d.missing + '</span>' : '0') + '</td>' +
        '<td>' + (d.warnings ? '<span class="s-low">' + d.warnings + '</span>' : '0') + '</td>' +
        '<td>' + d.weightShare.toFixed(1) + '</td>' +
        '<td class="left small muted">' + esc(t.dom_desc[d.name]) + '</td></tr>';
    }).join('');
    var tot = result.totals;
    var heads = t.ov_heads.map(function (h, i) { return '<th' + (i === 0 || i === 8 ? ' class="left"' : '') + '>' + esc(h) + '</th>'; }).join('');
    var legend = u.legend.map(function (l, i) {
      var colors = ['#2e7d32', '#e0a800', '#c87137', '#c0392b'];
      return '<span><span class="dot" style="background:' + colors[i] + '"></span>' +
        esc(fmt(l, { u: s.utamaThreshold, m: s.madyaThreshold, p: s.pratamaThreshold })) + '</span>';
    }).join('');

    return '' +
      '<div class="card">' +
        '<div class="overview-hero">' +
          '<div class="hero-col">' +
            '<div class="hero-score">' +
              '<div class="hero-label">' + esc(t.ov_score) + '</div>' +
              '<div class="big">' + result.overallText + '</div>' +
              '<div class="hero-label">' + esc(t.ov_grade) + '</div>' +
              '<div class="grade">' + esc(result.grade) + '</div>' +
            '</div>' +
            '<div class="hero-bgc">' +
              '<div class="hero-label">' + esc(t.ov_bgc) + '</div>' +
              '<div class="bgc-grade">' + esc(result.bgc.grade) + '</div>' +
              '<div class="bgc-pct">' + (result.bgc.score === null ? '' : result.bgc.score.toFixed(1) + '%') + '</div>' +
            '</div>' +
          '</div>' +
          '<div>' +
            '<div class="meaning"><div class="hero-label dark">' + esc(t.ov_meaning) + '</div>' +
              '<b>' + esc(result.dual) + '</b><br>' + esc(result.meaning) + '</div>' +
            '<div class="charts">' +
              '<div class="chart-box"><h3>' + esc(t.radar) + '</h3>' + Charts.radar(result.domains) + '</div>' +
              '<div class="chart-box"><h3>' + esc(t.bar) + '</h3>' + Charts.bars(result.domains, s) + '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="card">' +
        '<div class="section-title">' + esc(t.ov_table.replace(/^■\s*/, '')) + '</div>' +
        '<div class="table-wrap"><table class="grid"><thead><tr>' + heads + '</tr></thead><tbody>' + rows +
        '<tr class="total"><td class="left">' + esc(t.ov_total) + '</td><td class="' + scoreClass(result.overall) + '">' + result.overallText +
          '</td><td>' + esc(result.grade) + '</td><td>' + tot.scored + '</td><td>' + tot.excluded + '</td><td>' + tot.missing +
          '</td><td>' + tot.warnings + '</td><td>' + tot.weightShare + '</td><td class="left small">' + esc(t.ov_total_note) + '</td></tr>' +
        '</tbody></table></div>' +
        '<div class="legend">' + legend + '</div>' +
      '</div>' +
      '<div class="card">' +
        '<div class="section-title">' + esc(t.guide_title.replace(/^■\s*/, '')) + '</div>' +
        '<ul class="guide">' + t.guide.map(function (g) { return '<li>' + esc(g.replace(/^\d+\.\s*/, '').replace(/\s*\((column E|E열)\)/, '')) + '</li>'; }).join('') + '</ul>' +
        '<p class="small muted">' + esc(t.ov_map.replace(/^■\s*/, '')) + '</p>' +
        '<p class="small muted">' + esc(fmt(u.scoreNote, { ver: verLabel() })) + '</p>' +
      '</div>';
  }

  // ---- domain view ---------------------------------------------------------
  function domainHeader(d) {
    return '<span class="dom-score ' + scoreClass(d.score) + '">' + d.scoreText + '</span>' +
      '<span class="dom-grade">' + esc(d.grade) + '</span><span class="small muted">' + esc(d.summary) + '</span>';
  }

  function renderDomain(code, result) {
    var meta = domainMeta(code);
    var d = result.domains.filter(function (x) { return x.code === code; })[0];
    var kpis = CAT.KPIS.filter(function (k) { return k.domain === code; });
    var cards = kpis.map(function (kpi) { return renderKpiCard(kpi, meta.color, result.kpis[kpi.id]); }).join('');
    return '<div class="card"><div class="section-title" style="color:' + meta.color + '">' +
      esc(T().dom_title.replace('{}', meta.name[state.lang])) + ' · ' + kpis.length + U().kpis + '</div>' +
      '<div class="dom-head" id="domHead">' + domainHeader(d) + '</div>' +
      '<p class="small muted">' + esc(U().domainHint) + '</p></div>' + cards;
  }

  function fieldHtml(kpi, inp, r) {
    var t = T(), u = U(), lang = state.lang;
    var tag = { measured: u.tagMeasured, param: u.tagParam, ref: u.tagRef, link: u.tagLink }[inp.role];
    var title = { measured: t.d_input, param: t.d_param, ref: t.d_ref, link: t.d_link + (inp.source ? inp.source[lang] : '') }[inp.role];
    var input;
    if (inp.role === 'link') {
      input = '<input type="text" class="link" readonly tabindex="-1" data-linkkpi="' + kpi.id + '" data-linkkey="' + inp.key +
        '" value="' + esc(showNum(r.v[inp.key])) + '" />';
    } else {
      var val = state.values[kpi.id][inp.key];
      var attrs = inp.intRange ? ' min="' + inp.intRange[0] + '" max="' + inp.intRange[1] + '" step="1"'
        : (inp.allowNegative ? ' step="any"' : ' min="0" step="any"');
      input = '<input type="number" class="' + inp.role + '"' + attrs + ' data-kpi="' + kpi.id + '" data-key="' + inp.key +
        '" value="' + (val === null || val === undefined ? '' : val) + '" />';
    }
    return '<div class="field" title="' + esc(title) + '"><label>' + esc(inp.label[lang]) +
      ' <span class="role role-' + inp.role + '">' + esc(tag) + '</span></label><div class="row">' + input +
      '<span class="unit">' + esc(inp.unit[lang]) + '</span></div></div>';
  }

  function renderKpiCard(kpi, color, r) {
    var t = T(), lang = state.lang;
    var tags = '[' + t.mand[String(kpi.mandatory)] + ' · ' + t.type[kpi.type] + ' · ' + t.stage_tag.replace('{}', kpi.stage) + ']';
    var inputs = kpi.inputs.map(function (i) { return fieldHtml(kpi, i, r); }).join('');
    return '<div class="kpi st-' + r.state + '" id="card-' + kpi.id + '">' +
      '<div class="kpi-head" style="background:' + color + '">' +
        '<div><span class="id">' + kpi.id + '</span> · ' + esc(kpi.name[lang]) + ' <span class="tags">' + esc(tags) + '</span></div>' +
        '<div class="kpi-head-right"><button class="dash-link" type="button" data-dash-kpi="' + kpi.id + '">' + esc(DASH.TX[state.lang].openDash) + ' ›</button>' +
        '<div class="kpi-score-badge" id="score-' + kpi.id + '">' + badgeText(r) + '</div></div>' +
      '</div>' +
      '<div class="kpi-body">' +
        '<div class="formula"><b>' + esc(t.formula) + ':</b> ' + esc(kpi.formula[lang]) + '</div>' +
        '<label class="apply"><input type="checkbox" data-apply="' + kpi.id + '"' + (state.excluded[kpi.id] ? '' : ' checked') + ' /> ' +
          esc(t.apply) + ' <span class="small muted">(' + esc(t.apply_desc) + ')</span></label>' +
        '<div class="inputs-grid">' + inputs + '</div>' +
        '<div class="results" id="results-' + kpi.id + '">' + renderResults(kpi, r) + '</div>' +
      '</div>' +
    '</div>';
  }

  function badgeText(r) { return r.score !== null ? r.score.toFixed(1) : (r.state === 'missing' ? '—' : 'N/A'); }

  function renderResults(kpi, r) {
    var t = T(), u = U();
    var sec = r.secondary.map(function (s) {
      return '<span class="metric">' + esc(t.calc) + ' ' + esc(s.label) + ': <b>' + esc(s.value === null ? s.text : showNum(s.value)) + '</b> ' + esc(s.unit) + '</span>';
    }).join('');
    var weight = kpi.bgc ? u.notScored : u.weightOf + ' ' + r.nominalWeight + ' (' + t.mand[String(kpi.mandatory)] + ')';
    var score = r.score !== null
      ? '<b class="' + scoreClass(r.score) + '">' + r.score.toFixed(1) + '</b> ' + esc(u.pts)
      : '<b class="s-none">' + badgeText(r) + '</b>';
    return '<span class="metric">' + esc(u.achievement) + ': ' + score + ' · ' + esc(weight) + '</span>' + sec +
      '<span class="warn ' + statusClass(r.status) + '">' + esc(r.status) + '</span>';
  }

  // ---- settings ------------------------------------------------------------
  function renderSettings() {
    var t = T(), u = U(), lang = state.lang;
    var fields = CAT.SETTINGS_META.map(function (m) {
      var val = state.settings[m.key], input;
      if (m.kind === 'stage') {
        input = '<select data-setting="stage">' + [1, 2, 3].map(function (n) {
          return '<option value="' + n + '"' + (Number(val) === n ? ' selected' : '') + '>' + esc(u.stageOpts[n - 1]) + '</option>';
        }).join('') + '</select>';
      } else if (m.kind === 'yesno') {
        input = '<select data-setting="bgcMandatory">' +
          '<option value="true"' + (val ? ' selected' : '') + '>' + esc(t.yes_no[0]) + '</option>' +
          '<option value="false"' + (val ? '' : ' selected') + '>' + esc(t.yes_no[1]) + '</option></select>';
      } else {
        input = '<input type="' + (m.kind === 'text' ? 'text' : 'number') + '"' + (m.kind === 'number' ? ' min="0" step="any"' : '') +
          ' data-setting="' + m.key + '" value="' + esc(val === null || val === undefined ? '' : val) + '" />';
      }
      return '<div class="field"><label>' + esc(m.label[lang]) + '</label>' + input +
        '<span class="small muted">' + esc(m.hint[lang]) + '</span></div>';
    }).join('');
    return '<div class="card"><div class="section-title">' + esc(t.set_title.replace(/^⚙\s*/, '')) + '</div>' +
      '<div class="settings-grid">' + fields + '</div>' +
      '<p class="small muted" style="margin-top:12px">' + esc(t.set_notes[0]) + '</p></div>';
  }

  // ---- saved ---------------------------------------------------------------
  function renderSaved() {
    var u = U();
    return '<div class="card"><div class="section-title">' + esc(u.saveTitle) + '</div>' +
      '<div class="toolbar">' +
        '<input type="text" id="saveName" placeholder="' + esc(u.namePh) + '" />' +
        '<button class="btn" id="btnSave">' + esc(u.saveNew) + '</button>' +
        (state.currentId ? '<button class="btn secondary" id="btnUpdate">' + esc(fmt(u.update, { id: state.currentId })) + '</button>' : '') +
        '<button class="btn secondary" id="btnExport">' + esc(u.exportJson) + '</button>' +
        '<label class="btn secondary" style="cursor:pointer">' + esc(u.importJson) + '<input type="file" id="fileImport" accept="application/json" style="display:none" /></label>' +
      '</div>' +
      '<div class="toolbar">' +
        '<button class="btn secondary" id="btnDemo">' + esc(u.demo) + '</button>' +
        '<button class="btn danger" id="btnBlank">' + esc(u.blank) + '</button>' +
      '</div>' +
      '<p class="small muted" id="storeNote"></p>' +
      '<div id="savedList"><p class="muted small">' + esc(u.loading) + '</p></div>' +
      '</div>';
  }

  function refreshSavedList() {
    store.list().then(function (rows) {
      var el = $('#savedList'), u = U();
      if (!el) return;
      var note = $('#storeNote');
      if (note) note.textContent = state.storeMode === 'local' ? u.localMode : u.serverMode;
      if (!rows.length) { el.innerHTML = '<p class="muted small">' + esc(u.none) + '</p>'; return; }
      el.innerHTML = rows.map(function (r) {
        return '<div class="saved-item"><div class="info"><b>' + esc(r.name) + '</b> ' +
          '<span>· ' + esc(r.buildingName || '') + ' · ' + (r.overall !== null && r.overall !== undefined ? Number(r.overall).toFixed(1) : '–') + ' ' +
          esc(r.grade || '') + (r.bgcGrade ? ' · BGC ' + esc(r.bgcGrade) : '') +
          ' · ' + new Date(r.updatedAt).toLocaleString() + '</span></div>' +
          '<div><button class="btn secondary" data-load="' + r.id + '">' + esc(u.load) + '</button> ' +
          '<button class="btn danger" data-del="' + r.id + '">' + esc(u.del) + '</button></div></div>';
      }).join('');
    });
  }

  // ---- render dispatch -----------------------------------------------------
  function render() {
    var result = compute();
    renderChrome();
    renderTop(result);
    renderTabs(result);
    var view = state.activeView, html;
    if (view === 'overview') html = renderOverview(result);
    else if (view === 'dashboard') html = renderDashboard(result);
    else if (view === 'settings') html = renderSettings();
    else if (view === 'saved') html = renderSaved();
    else html = renderDomain(view, result);
    document.body.classList.toggle('view-dashboard', view === 'dashboard');
    $('#view').innerHTML = html;
    if (view === 'saved') refreshSavedList();
    if (view === 'dashboard' && state.history === null) loadHistory();
  }

  // ---- dashboard -----------------------------------------------------------
  // Trend points: saved assessments of the same building (latest save per assessment year) plus the current state,
  // which replaces a saved point of the same year.
  function historyPoints(result) {
    var year = String(state.settings.year === null || state.settings.year === undefined ? '' : state.settings.year);
    var byYear = {};
    (state.history || []).forEach(function (h) {
      if (String(h.year) === year) return;
      var ex = {}; (h.payload.excluded || []).forEach(function (k) { ex[k] = true; });
      byYear[h.year] = ENGINE.compute(CAT, { settings: h.payload.settings, values: h.payload.values, excluded: ex }, state.lang);
    });
    byYear[year] = result;
    return Object.keys(byYear).sort(function (a, b) { return Number(a) - Number(b); })
      .map(function (y) { return { label: y, result: byYear[y] }; });
  }

  function renderDashboard(result) {
    var d = state.dash;
    var ctx = {
      cat: CAT, spec: DSPEC, engine: ENGINE, result: result, settings: state.settings, lang: state.lang, T: T(),
      values: d.kpi ? state.values[d.kpi] : {}, hist: historyPoints(result),
      building: state.settings.buildingName || '-', year: state.settings.year === null || state.settings.year === undefined ? '-' : state.settings.year
    };
    return DASH.render(ctx, d);
  }

  function loadHistory() {
    state.history = [];
    var name = state.settings.buildingName;
    store.list().then(function (rows) {
      rows = rows.filter(function (r) { return r.buildingName === name; }).slice(0, 30);
      return Promise.all(rows.map(function (r) {
        return r.payload ? Promise.resolve(r) : store.get(r.id);
      }));
    }).then(function (full) {
      var latest = {};
      full.forEach(function (r) {
        if (!r || !r.payload || !r.payload.settings) return;
        var y = r.payload.settings.year;
        if (y === null || y === undefined || y === '') return;
        if (!latest[y] || latest[y].updatedAt < r.updatedAt) latest[y] = r;
      });
      state.history = Object.keys(latest).map(function (y) { return { year: y, payload: latest[y].payload }; });
      if (state.activeView === 'dashboard' && state.history.length) render();
    }).catch(function () { /* no saved assessments: the trend panels say so */ });
  }

  function openDash(level, domain, kpi) {
    state.activeView = 'dashboard';
    state.dash = { level: level, domain: domain || null, kpi: kpi || null };
    var hash = '#dashboard' + (kpi ? '/' + kpi : domain ? '/' + domain : '');
    if (location.hash !== hash) history.replaceState(null, '', hash);
    render();
    window.scrollTo(0, 0);
  }

  // #dashboard, #dashboard/ENE, #dashboard/ENE-01 open that dashboard (bookmarkable)
  function dashFromHash() {
    var m = /^#dashboard(?:\/([A-Z]{3})(-\d{2})?)?$/.exec(location.hash);
    if (!m) return false;
    var dom = m[1] && domainMeta(m[1]) ? m[1] : null;
    var kid = dom && m[2] && CAT.KPIS.some(function (k) { return k.id === m[1] + m[2]; }) ? m[1] + m[2] : null;
    state.activeView = 'dashboard';
    state.dash = kid ? { level: 'kpi', domain: null, kpi: kid } : dom ? { level: 'domain', domain: dom, kpi: null } : { level: 'overview', domain: null, kpi: null };
    return true;
  }

  // Live update of the current view without re-rendering inputs (keeps typing focus).
  function liveUpdate() {
    var result = compute();
    renderTop(result);
    renderTabs(result);
    if (!isDomainView()) return;
    var code = state.activeView;
    var d = result.domains.filter(function (x) { return x.code === code; })[0];
    var head = $('#domHead');
    if (head) head.innerHTML = domainHeader(d);
    CAT.KPIS.filter(function (k) { return k.domain === code; }).forEach(function (kpi) {
      var r = result.kpis[kpi.id];
      var card = document.getElementById('card-' + kpi.id);
      if (!card) return;
      card.className = 'kpi st-' + r.state;
      document.getElementById('score-' + kpi.id).textContent = badgeText(r);
      document.getElementById('results-' + kpi.id).innerHTML = renderResults(kpi, r);
      Array.prototype.forEach.call(card.querySelectorAll('input[data-linkkey]'), function (el) {
        el.value = showNum(r.v[el.dataset.linkkey]);
      });
    });
  }

  // ---- events --------------------------------------------------------------
  $('#tabs').addEventListener('click', function (e) {
    var btn = e.target.closest('.tab');
    if (!btn) return;
    state.activeView = btn.dataset.view;
    if (state.activeView === 'dashboard') return openDash(state.dash.level, state.dash.domain, state.dash.kpi);
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    render();
    window.scrollTo(0, 0);
  });

  $('#langBtn').addEventListener('click', function () {
    var wasDemoName = state.settings.buildingName === CAT.SETTINGS_META[0].demoName[state.lang];
    state.lang = state.lang === 'en' ? 'ko' : 'en';
    if (wasDemoName) state.settings.buildingName = CAT.SETTINGS_META[0].demoName[state.lang];
    try { localStorage.setItem(LS_LANG, state.lang); } catch (e) { /* ignore */ }
    render();
  });

  $('#view').addEventListener('input', function (e) {
    var t = e.target;
    if (t.dataset.kpi) {
      state.values[t.dataset.kpi][t.dataset.key] = ENGINE.toRaw(t.value);   // empty -> null (blank cell)
      liveUpdate();
    } else if (t.dataset.setting && t.tagName === 'INPUT') {
      state.settings[t.dataset.setting] = t.type === 'number' ? ENGINE.toRaw(t.value) : t.value;
      if (t.dataset.setting === 'buildingName') state.history = null;
      liveUpdate();
    }
  });

  $('#view').addEventListener('change', function (e) {
    var t = e.target;
    if (t.id === 'fileImport') return importJson(t.files[0]);
    if (t.dataset.dashSelect === 'kpi') return openDash('kpi', null, t.value);
    if (t.dataset.dashSelect === 'domain') return openDash('domain', t.value, null);
    if (t.dataset.apply) {
      if (t.checked) delete state.excluded[t.dataset.apply]; else state.excluded[t.dataset.apply] = true;
      liveUpdate();
    } else if (t.dataset.setting === 'stage') {
      state.settings.stage = Number(t.value); liveUpdate();
    } else if (t.dataset.setting === 'bgcMandatory') {
      state.settings.bgcMandatory = t.value === 'true'; liveUpdate();
    }
  });

  $('#view').addEventListener('click', function (e) {
    var t = e.target;
    var dk = t.closest('[data-dash-kpi]'), dd = t.closest('[data-dash-domain]'), dl = t.closest('[data-dash-level]');
    if (dk) return openDash('kpi', null, dk.dataset.dashKpi);
    if (dd) return openDash('domain', dd.dataset.dashDomain, null);
    if (dl) return openDash('overview');
    if (t.id === 'btnDashPrint') return window.print();
    if (t.id === 'btnSave') return saveAssessment(false);
    if (t.id === 'btnUpdate') return saveAssessment(true);
    if (t.id === 'btnExport') return exportJson();
    if (t.id === 'btnDemo') return fillDemo();
    if (t.id === 'btnBlank') return clearMeasured();
    if (t.dataset.load) return loadAssessment(t.dataset.load);
    if (t.dataset.del) return deleteAssessment(t.dataset.del);
  });

  // ---- actions -------------------------------------------------------------
  function payload() {
    return { toolVersion: CAT.VERSION.version, settings: state.settings, values: state.values, excluded: Object.keys(state.excluded) };
  }

  // Apply a saved payload. Unknown keys are dropped; with another tool version the form starts blank,
  // so KPIs whose inputs changed show up as "Missing" instead of silently mixing in demo values.
  function applyPayload(data) {
    var sameVersion = data.toolVersion === CAT.VERSION.version;
    state.history = null;
    state.settings = Object.assign(demoSettings(), data.settings || {});
    state.values = buildValues(!sameVersion);
    var v = data.values || {};
    Object.keys(v).forEach(function (kid) {
      var target = state.values[kid];
      if (!target) return;
      Object.keys(v[kid] || {}).forEach(function (key) {
        if (Object.prototype.hasOwnProperty.call(target, key)) target[key] = ENGINE.toRaw(v[kid][key]);
      });
    });
    state.excluded = {};
    (Array.isArray(data.excluded) ? data.excluded : Object.keys(data.excluded || {})).forEach(function (kid) { state.excluded[kid] = true; });
    return sameVersion;
  }

  function saveAssessment(isUpdate) {
    var u = U(), nameEl = $('#saveName');
    var name = nameEl ? nameEl.value.trim() : '';
    if (!isUpdate && !name) { flash(u.needName, true); return; }
    var body = Object.assign({ name: name || undefined }, payload());
    if (isUpdate && state.currentId) {
      store.update(state.currentId, body).then(function () { state.history = null; flash(fmt(u.updated, { id: state.currentId })); refreshSavedList(); });
    } else {
      store.create(body).then(function (saved) { state.history = null; state.currentId = saved.id; flash(fmt(u.savedOk, { id: saved.id })); render(); });
    }
  }

  function loadAssessment(id) {
    store.get(id).then(function (row) {
      var same = applyPayload(row.payload);
      state.currentId = row.id; state.activeView = 'overview'; state.history = null;
      render();
      if (same) flash(fmt(U().loaded, { name: row.name }));
      else flash(fmt(U().oldVersion, { v: row.payload.toolVersion || 'v1' }), true, 9000);
    });
  }

  function deleteAssessment(id) {
    if (!confirm(U().confirmDel)) return;
    store.remove(id).then(function () {
      if (String(state.currentId) === String(id)) state.currentId = null;
      state.history = null;
      flash(fmt(U().deleted, { id: id })); render();
    });
  }

  function fillDemo() {
    if (!confirm(U().confirmDemo)) return;
    state.settings = demoSettings(); state.values = buildValues(false); state.excluded = {}; state.currentId = null; state.history = null;
    state.activeView = 'overview'; render(); flash(U().demoDone);
  }

  function clearMeasured() {
    if (!confirm(U().confirmBlank)) return;
    var blank = buildValues(true);
    Object.keys(blank).forEach(function (kid) {
      Object.keys(blank[kid]).forEach(function (key) {
        if (blank[kid][key] !== null) blank[kid][key] = state.values[kid][key];   // keep the user's targets
      });
    });
    state.values = blank; state.currentId = null; state.activeView = 'overview'; render(); flash(U().blankDone);
  }

  function exportJson() {
    var blob = new Blob([JSON.stringify(payload(), null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = (String(state.settings.buildingName || 'assessment')).replace(/[^\w.\-가-힣]+/g, '_') + '.json';
    a.click(); URL.revokeObjectURL(a.href);
  }

  function importJson(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var data = JSON.parse(reader.result);
        var same = applyPayload(data);
        state.currentId = null; state.activeView = 'overview';
        render();
        if (same) flash(U().imported);
        else flash(fmt(U().oldVersion, { v: data.toolVersion || 'v1' }), true, 9000);
      } catch (err) { flash(U().badJson, true); }
    };
    reader.readAsText(file);
  }

  // ---- storage: REST API when the Node server is there, otherwise this browser's localStorage ----------
  function api(method, url, body) {
    return fetch(url, {
      method: method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined
    }).then(function (res) {
      var json = (res.headers.get('content-type') || '').indexOf('application/json') >= 0;
      if (!res.ok) {
        if (!json) throw new Error(res.statusText || 'Request failed');
        return res.json().then(function (e) { throw new Error(e.error || res.statusText); });
      }
      if (res.status === 204) return null;
      if (!json) throw new Error('Not an API response');
      return res.json();
    });
  }

  function localRows() {
    try { return JSON.parse(localStorage.getItem(LS_SAVED) || '[]'); } catch (e) { return []; }
  }
  function localWrite(rows) { localStorage.setItem(LS_SAVED, JSON.stringify(rows)); }
  function localRecord(id, body, createdAt) {
    var p = { toolVersion: body.toolVersion, settings: body.settings, values: body.values, excluded: body.excluded };
    var ex = {}; (body.excluded || []).forEach(function (k) { ex[k] = true; });
    var r = ENGINE.compute(CAT, { settings: p.settings, values: p.values, excluded: ex }, 'en');
    var now = new Date().toISOString();
    return { id: id, name: body.name, buildingName: p.settings.buildingName, overall: r.overall, grade: r.grade,
      bgcGrade: r.bgc.grade, payload: p, createdAt: createdAt || now, updatedAt: now };
  }

  var store = {
    ready: function () {       // decide once whether the API exists
      if (state.storeMode) return Promise.resolve(state.storeMode);
      return api('GET', 'api/assessments').then(function () { state.storeMode = 'server'; return 'server'; })
        .catch(function () { state.storeMode = 'local'; return 'local'; });
    },
    call: function (serverFn, localFn) {
      return this.ready().then(function (mode) { return mode === 'server' ? serverFn() : localFn(); })
        .catch(function (err) { flash(err.message || 'Request failed', true); throw err; });
    },
    list: function () {
      return this.call(function () { return api('GET', 'api/assessments'); },
        function () { return localRows().sort(function (a, b) { return a.updatedAt < b.updatedAt ? 1 : -1; }); });
    },
    get: function (id) {
      return this.call(function () { return api('GET', 'api/assessments/' + id); },
        function () { return localRows().filter(function (r) { return String(r.id) === String(id); })[0]; });
    },
    create: function (body) {
      return this.call(function () { return api('POST', 'api/assessments', body); }, function () {
        var rows = localRows();
        var id = rows.reduce(function (m, r) { return Math.max(m, Number(r.id) || 0); }, 0) + 1;
        var rec = localRecord(id, body); rows.push(rec); localWrite(rows); return rec;
      });
    },
    update: function (id, body) {
      return this.call(function () { return api('PUT', 'api/assessments/' + id, body); }, function () {
        var rows = localRows(), rec = null;
        rows = rows.map(function (r) {
          if (String(r.id) !== String(id)) return r;
          rec = localRecord(r.id, Object.assign({}, body, { name: body.name || r.name }), r.createdAt); return rec;
        });
        localWrite(rows); return rec;
      });
    },
    remove: function (id) {
      return this.call(function () { return api('DELETE', 'api/assessments/' + id); }, function () {
        localWrite(localRows().filter(function (r) { return String(r.id) !== String(id); })); return null;
      });
    }
  };

  var flashTimer;
  function flash(msg, isError, ms) {
    var el = $('#saveStatus');
    el.textContent = msg;
    el.style.color = isError ? '#c0392b' : '#2e7d32';
    clearTimeout(flashTimer);
    flashTimer = setTimeout(function () { el.textContent = ''; }, ms || 3500);
  }

  // ---- boot ----------------------------------------------------------------
  dashFromHash();
  render();
  window.addEventListener('hashchange', function () { if (dashFromHash()) { render(); window.scrollTo(0, 0); } });
}());
