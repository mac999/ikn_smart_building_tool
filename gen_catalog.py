# -*- coding: utf-8 -*-
"""
웹앱 KPI 카탈로그(public/js/catalog.js) 생성기

    python gen_catalog.py

엑셀 생성기의 KPI 정의(../build_kpi_excel.py, ../build_kpi_excel_en.py)와 문구(../kpi_excel_core.py)를
그대로 읽어 자바스크립트 카탈로그로 옮긴다. 산식은 엑셀에 들어가는 식(항목별 0~100 상한 포함)을
구문 분석해 같은 뜻의 자바스크립트로 바꾸므로 웹앱 계산이 엑셀과 어긋나지 않는다.

  엑셀                         자바스크립트
  {key}                        v["key"]          빈 칸은 0 (엑셀 산술과 같음)
  COUNT({a},{b})               X.count(r["a"], r["b"])   r = 입력 원값(빈 칸 null)
  a/b                          X.div(a, b)       분모 0이면 예외 → IFERROR 처럼 0점
  a^b                          X.pow(a, b)
  IF(c,a,b) / AND / OR         (c ? a : b) / && / ||
  AREA                         s.area            설정의 연면적

출력은 브라우저(window.KPICatalog)와 Node(require) 양쪽에서 쓰는 UMD 모듈이다.
"""
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(HERE, "public", "js", "catalog.js")
sys.path.insert(0, ROOT)

import build_kpi_excel as KO          # noqa: E402
import build_kpi_excel_en as EN       # noqa: E402
import kpi_excel_core as core         # noqa: E402

LANGS = ("ko", "en")
S = core.S

# 설정 시트 셀 → 웹앱 설정 키
SETTING_KEY = {"B2": "buildingName", "B3": "area", "B4": "occupants", "B5": "year", "B6": "parkingBays",
               "B8": "mandatoryWeight", "B9": "recommendedWeight", "B11": "utamaThreshold",
               "B12": "madyaThreshold", "B13": "pratamaThreshold", "B15": "stage", "B16": "bgcMandatory"}
TYPE_CODE = {"Adopt": "adopt", "Enhance": "enhance", "Introduce": "introduce"}


# ---------------------------------------------------------------- 엑셀 식 → 자바스크립트
TOKEN = re.compile(r"\s*(?:(?P<num>\d+(?:\.\d+)?)|\{(?P<key>\w+)\}|(?P<name>[A-Za-z_]\w*)|(?P<op><>|<=|>=|[-+*/^(),=<>]))")
CMP = {"=": "===", "<>": "!==", "<": "<", ">": ">", "<=": "<=", ">=": ">="}


class ExprError(Exception):
    pass


class Parser:
    """엑셀 식(이 도구가 쓰는 범위)을 자바스크립트 식 문자열로 바꾼다."""

    def __init__(self, text):
        self.text = text
        self.toks = []
        pos = 0
        while pos < len(text):
            m = TOKEN.match(text, pos)
            if not m or m.end() == pos:
                if text[pos:].strip() == "":
                    break
                raise ExprError(f"토큰 오류: {text!r} @ {pos}")
            pos = m.end()
            kind = m.lastgroup
            self.toks.append((kind, m.group(kind)))
        self.i = 0

    def peek(self):
        return self.toks[self.i] if self.i < len(self.toks) else (None, None)

    def take(self, kind=None, val=None):
        k, v = self.peek()
        if (kind and k != kind) or (val is not None and v != val):
            raise ExprError(f"{self.text!r}: {val or kind} 필요, {v!r} 발견")
        self.i += 1
        return v

    def parse(self):
        js = self.cmp()
        if self.i != len(self.toks):
            raise ExprError(f"{self.text!r}: 남은 토큰 {self.toks[self.i:]}")
        return js

    def cmp(self):
        left = self.add()
        k, v = self.peek()
        if k == "op" and v in CMP:
            self.i += 1
            return f"({left} {CMP[v]} {self.add()})"
        return left

    def add(self):
        left = self.mul()
        while self.peek() in (("op", "+"), ("op", "-")):
            op = self.take()
            left = f"({left} {op} {self.mul()})"
        return left

    def mul(self):
        left = self.pow()
        while self.peek() in (("op", "*"), ("op", "/")):
            op = self.take()
            right = self.pow()
            left = f"X.div({left}, {right})" if op == "/" else f"({left} * {right})"
        return left

    def pow(self):
        left = self.unary()
        while self.peek() == ("op", "^"):
            self.take()
            left = f"X.pow({left}, {self.unary()})"
        return left

    def unary(self):
        if self.peek() == ("op", "-"):
            self.take()
            return f"(-{self.unary()})"
        return self.primary()

    def primary(self):
        k, v = self.peek()
        if k == "num":
            self.i += 1
            return v
        if k == "key":
            self.i += 1
            return f'v["{v}"]'
        if k == "op" and v == "(":
            self.take()
            inner = self.cmp()
            self.take("op", ")")
            return inner
        if k == "name":
            self.i += 1
            if v == "AREA":
                return "s.area"
            if v in ("TRUE", "FALSE"):
                return v.lower()
            self.take("op", "(")
            if v == "COUNT":            # 인수는 입력 셀만 온다 → 원값(r)으로 숫자 개수를 센다
                keys = [self.take("key")]
                while self.peek() == ("op", ","):
                    self.take()
                    keys.append(self.take("key"))
                self.take("op", ")")
                return "X.count(" + ", ".join(f'r["{x}"]' for x in keys) + ")"
            args = [self.cmp()]
            while self.peek() == ("op", ","):
                self.take()
                args.append(self.cmp())
            self.take("op", ")")
            if v in ("MIN", "MAX", "ABS"):
                return f"Math.{v.lower()}(" + ", ".join(args) + ")"
            if v == "IF" and len(args) == 3:
                return f"({args[0]} ? {args[1]} : {args[2]})"
            if v == "AND":
                return "(" + " && ".join(args) + ")"
            if v == "OR":
                return "(" + " || ".join(args) + ")"
            if v == "NOT" and len(args) == 1:
                return f"(!{args[0]})"
            raise ExprError(f"{self.text!r}: 지원하지 않는 함수 {v}")
        raise ExprError(f"{self.text!r}: 예상하지 못한 토큰 {v!r}")


def to_js(expr):
    return Parser(expr).parse()


def fn(expr):
    return "function (v, r, s, X) { return " + to_js(expr) + "; }"


def J(x):
    return json.dumps(x, ensure_ascii=False)


def both(ko, en):
    return J({"ko": ko, "en": en})


# ---------------------------------------------------------------- 문구 (엑셀과 같은 문자열)
def excel_text(formula, repl):
    """="글자"&식&"글자" 꼴의 엑셀 문자열 식을 {이름} 자리표시자가 든 일반 문자열로 바꾼다."""
    s = formula.lstrip("=")
    for expr, name in repl.items():
        s = s.replace('"&' + expr + '&"', "{" + name + "}").replace('"&' + expr, "{" + name + '}"')
    assert s.startswith('"') and s.endswith('"') and "&" not in s.replace("&amp;", ""), s
    return s[1:-1]


def texts(lang):
    L = S[lang]
    keep = ["apply", "apply_opts", "apply_desc", "heads", "formula", "calc", "score", "pts", "na_calc",
            "d_input", "d_param", "d_ref", "d_link", "d_calc", "weight", "w_partial",
            "s_excl", "s_miss", "s_zero", "s_ok", "s_stage", "s_event", "s_bgc", "stage_tag", "yes_no",
            "dom_title", "dom_score", "wavg", "grade", "g_u", "g_m", "g_p", "g_below", "g_none", "g_missing", "g_cnt",
            "g_incomplete", "g_noapp", "set_title", "set_notes", "ov_title", "ov_sub", "ov_score", "ov_grade",
            "ov_meaning", "ov_bgc", "bgc_none", "bgc_below", "bgc_lbl", "perf_lbl", "m_u", "m_m", "m_p", "m_b",
            "m_none", "ov_table", "ov_heads", "ov_total", "ov_total_note", "dom_desc", "radar", "bar",
            "guide_title", "guide", "ov_map", "settings", "overview"]
    t = {k: L[k] for k in keep}
    t["m_inc"] = excel_text(L["m_inc"], {"{n}": "n"})
    t["dom_d2"] = excel_text(L["dom_d2"], {"COUNT(H5:H600)": "scored", "SUM(M5:M600)": "excluded",
                                           "SUM(L5:L600)": "missing", "SUM(J5:J600)": "warnings"})
    t["version"] = L["ver_fmt"].format(KO.VERSION, KO.VERSION_DATE)
    data = KO if lang == "ko" else EN
    t["mand"] = {"true": next(k["mand"] for k in data.K if k["mand"] in ("의무", "Mandatory")),
                 "false": next(k["mand"] for k in data.K if k["mand"] in ("권고", "Recommended"))}
    types = {}
    for a, b in zip(data.K, EN.K):
        types[TYPE_CODE[b["typ"]]] = a["typ"]
    t["type"] = types
    return t


# ---------------------------------------------------------------- KPI
def link_js(lk, kid, kp_by_id, labels, lang_data):
    """Link → (자바스크립트 객체, {lang: 출처 문구})"""
    if lk.kind == "SET":
        cell = lk.ref
        src = {lg: f'{S[lg]["settings"]} › ' + S[lg]["set_rows"][int(cell[1:]) - 2][0] for lg in LANGS}
        return {"kind": "SET", "setting": SETTING_KEY[cell]}, src
    if lk.kind == "SELF":
        return {"kind": "SELF", "key": lk.key}, {lg: labels[lg][lk.key] for lg in LANGS}
    src = {}
    for lg in LANGS:
        ref = kp_by_id[lg][lk.ref]
        if lk.key:
            lab = next(i[1] for i in ref["inputs"] if i[0] == lk.key)
        else:
            lab = ref["sec"][lk.sec][0]
            assert "/" not in ref["sec"][lk.sec][1], f"{kid}: 연계한 [산출] 식에 나눗셈이 있으면 오류값이 넘어올 수 있다"
        src[lg] = f"{lk.ref} › {lab}"
    obj = {"kind": "KPI", "kpi": lk.ref}
    obj.update({"key": lk.key} if lk.key else {"sec": lk.sec})
    return obj, src


def kpi_js(ko, en, kp_by_id):
    kid = ko["id"]
    roles = KO.ROLES[kid]
    labels = {"ko": {i[0]: i[1] for i in ko["inputs"]}, "en": {i[0]: i[1] for i in en["inputs"]}}
    out = ["    {"]
    out.append(f'      id: {J(kid)}, domain: {J(kid[:3])}, mandatory: {J(en["mand"] == "Mandatory")}, '
               f'type: {J(TYPE_CODE[en["typ"]])}, stage: {ko["stage"]}, bgc: {J(bool(ko.get("bgc")))},')
    out.append(f'      name: {both(ko["name"], en["name"])},')
    out.append(f'      formula: {both(ko["formula"], en["formula"])},')

    inputs = []
    for (key, klabel, default, kunit), (_, elabel, _, eunit) in zip(ko["inputs"], en["inputs"]):
        role = roles[key]
        item = [f'key: {J(key)}', f'role: {J(role)}', f'label: {both(klabel, elabel)}', f'unit: {both(kunit, eunit)}']
        if role == "link":
            obj, src = link_js(default, kid, kp_by_id, labels, None)
            item.append(f"link: {J(obj)}")
            item.append(f"source: {J(src)}")
        else:
            item.append(f"def: {J(default)}")
            rng = ko.get("int_range", {}).get(key)
            if rng:
                item.append(f"intRange: {J(list(rng))}")
            if key == "pmv":           # PMV 는 음수가 될 수 있다 (엑셀에서도 0 이상 검증을 걸지 않음)
                item.append("allowNegative: true")
        inputs.append("{ " + ", ".join(item) + " }")
    out.append("      inputs: [\n        " + ",\n        ".join(inputs) + "\n      ],")

    sec = []
    for (klabel, texpr, kunit), (elabel, _, eunit) in zip(ko.get("sec", []), en.get("sec", [])):
        sec.append(f"{{ label: {both(klabel, elabel)}, unit: {both(kunit, eunit)}, calc: {fn(texpr)} }}")
    out.append("      secondary: [" + (("\n        " + ",\n        ".join(sec) + "\n      ") if sec else "") + "],")

    measured = core.measured_keys(ko, roles)
    out.append(f"      measured: {J(measured)},")
    out.append(f"      countLinks: {J([] if measured else [k for k, rl in roles.items() if rl == 'link'])},")
    out.append(f"      partial: {J(len(measured) >= 2)},")
    out.append("      score: " + fn(core.cap_terms(ko["expr"], ko.get("nocap", ()))) + ",")
    out.append("      naIf: " + (fn(ko["na_if"]) if ko.get("na_if") else "null") + ",")

    # 점검(G열)과 같은 순서: 분모 0 → 연면적 0 → 분자 > 분모 → 추가 점검
    checks = []
    for key, _ in ko.get("denoms", []):
        msg = {lg: S[lg]["w_div0"].format(labels[lg][key]) for lg in LANGS}
        checks.append(f'{{ cond: {fn("{" + key + "}=0")}, msg: {J(msg)} }}')
    if "AREA" in ko["expr"]:
        checks.append(f'{{ cond: {fn("AREA=0")}, msg: {J({lg: S[lg]["w_area"] for lg in LANGS})} }}')
    for a, b in core.ratio_pairs(ko, roles):
        msg = {lg: S[lg]["w_ratio"].format(labels[lg][a], labels[lg][b]) for lg in LANGS}
        checks.append(f'{{ cond: {fn("AND({%s}>0,{%s}>{%s})" % (b, a, b))}, msg: {J(msg)} }}')
    for (cond, kmsg), (_, emsg) in zip(ko.get("extra_warn", []), en.get("extra_warn", [])):
        checks.append(f'{{ cond: {fn(cond)}, msg: {J({"ko": kmsg + ". ", "en": emsg + ". "})} }}')
    out.append("      checks: [" + (("\n        " + ",\n        ".join(checks) + "\n      ") if checks else "") + "]")
    out.append("    }")
    return "\n".join(out)


def build_text():
    """catalog.js 전체 내용을 문자열로 만든다 (tests/03_check_webapp.py 가 파일과 비교해 최신 여부를 확인한다)."""
    kp_by_id = {"ko": {k["id"]: k for k in KO.K}, "en": {k["id"]: k for k in EN.K}}
    lines = []
    lines.append("// AUTO-GENERATED by gen_catalog.py from ../build_kpi_excel.py, ../build_kpi_excel_en.py — do not edit by hand.")
    lines.append(f"// KPI catalog of the assessment tool {KO.VERSION} ({KO.VERSION_DATE}): 6 domains, {len(KO.K)} KPIs, Korean + English.")
    lines.append("// Formulas are the Excel expressions translated to JavaScript (see gen_catalog.py).")
    lines.append("(function (root, factory) {")
    lines.append("  if (typeof module === 'object' && module.exports) module.exports = factory();")
    lines.append("  else root.KPICatalog = factory();")
    lines.append("}(typeof self !== 'undefined' ? self : this, function () {")
    lines.append("  'use strict';")
    lines.append(f"  var VERSION = {J({'version': KO.VERSION, 'date': KO.VERSION_DATE})};")

    lines.append("  var DOMAINS = [")
    for (kname, code, color), (ename, _, _) in zip(KO.DOMAINS, EN.DOMAINS):
        lines.append(f"    {{ code: {J(code)}, color: {J('#' + color)}, name: {both(kname, ename)} }},")
    lines.append("  ];")

    # 설정 기본값(데모)과 화면 표시용 정보
    rows = {lg: S[lg]["set_rows"] for lg in LANGS}
    defaults = {}
    meta = []
    for i, row in enumerate(rows["en"]):
        cell = f"B{2 + i}"
        if cell not in SETTING_KEY:
            continue
        key = SETTING_KEY[cell]
        val = row[1]
        if key == "bgcMandatory":
            val = val == S["en"]["yes_no"][0]
        defaults[key] = val
        kind = {"buildingName": "text", "stage": "stage", "bgcMandatory": "yesno"}.get(key, "number")
        meta.append({"key": key, "kind": kind,
                     "label": {lg: rows[lg][i][0] for lg in LANGS}, "hint": {lg: rows[lg][i][3] for lg in LANGS},
                     "demoName": {lg: rows[lg][i][1] for lg in LANGS} if key == "buildingName" else None})
    lines.append("  var DEFAULT_SETTINGS = " + J(defaults) + ";")
    lines.append("  var SETTINGS_META = [")
    for m in meta:
        if m["demoName"] is None:
            del m["demoName"]
        lines.append("    " + J(m) + ",")
    lines.append("  ];")

    lines.append("  var TEXT = {")
    for lg in LANGS:
        lines.append(f"    {lg}: " + J(texts(lg)) + ",")
    lines.append("  };")

    lines.append("  var KPIS = [")
    lines.append(",\n".join(kpi_js(a, b, kp_by_id) for a, b in zip(KO.K, EN.K)))
    lines.append("  ];")
    lines.append("  return { VERSION: VERSION, DOMAINS: DOMAINS, KPIS: KPIS, DEFAULT_SETTINGS: DEFAULT_SETTINGS,")
    lines.append("           SETTINGS_META: SETTINGS_META, TEXT: TEXT };")
    lines.append("}));")
    return "\n".join(lines) + "\n"


def main():
    with open(OUT, "w", encoding="utf-8", newline="\n") as f:
        f.write(build_text())
    print("Wrote", OUT)
    print("Domains:", len(KO.DOMAINS), "| KPIs:", len(KO.K), "| version:", KO.VERSION, KO.VERSION_DATE)


if __name__ == "__main__":
    main()
