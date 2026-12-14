# -*- coding: utf-8 -*-
"""KPI 대시보드 정의(public/js/dashspec.js)를 만든다.

보고서의 KPI별 대시보드 화면(별첨, 05_KPI_대시보드_화면)을 그린 측정지표 구성(dashboard_measures.py — 대시보드
화면 생성 프로그램의 kpi_measures.py 사본)을 웹앱의 입력 키로 바꿔 적는다. 측정지표가 가리키는 입력 항목 이름은
영문 정의(../build_kpi_excel_en.py)의 입력 라벨·[산출] 라벨과 맞춰 찾는다.

실행:  python gen_dashboards.py          -> public/js/dashspec.js
       python gen_dashboards.py --check  -> 파일이 최신인지 확인만 (다르면 종료 코드 1)
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(HERE, "public", "js", "dashspec.js")
sys.path.insert(0, ROOT)
sys.path.insert(0, HERE)

import build_kpi_excel as KO          # noqa: E402
import build_kpi_excel_en as EN       # noqa: E402
from dashboard_measures import M      # noqa: E402

TEMPLATES = {
    "T1": {"ko": "비율 충족형", "en": "Ratio Compliance"},
    "T2": {"ko": "목표 달성형", "en": "Target Attainment"},
    "T3": {"ko": "시간·가용성형", "en": "Time and Availability"},
    "T4": {"ko": "지수·설문형", "en": "Index and Survey"},
}

# 측정지표 이름(한국어). 키는 (KPI, 영문 이름)
KO_LABEL = {
    ("GOV-01", "R1 Linked systems"): "R1 시스템 연계율",
    ("GOV-01", "R2 Data collection"): "R2 데이터 수집률",
    ("GOV-01", "R3 Auto-control"): "R3 자동제어 성공률",
    ("GOV-02", "R1 Std API interfaces"): "R1 표준 API 적용률",
    ("GOV-02", "R2 Std schema datasets"): "R2 표준 스키마 적용률",
    ("GOV-02", "R3 Metadata registered"): "R3 메타데이터 등록률",
    ("GOV-03", "R1 Controls met"): "R1 보안 통제 충족률",
    ("GOV-03", "R2 Patches on time"): "R2 기한 내 패치율",
    ("GOV-03", "R3 Incident-free rate"): "R3 무사고율",
    ("GOV-04", "R1 BIM-linked"): "R1 BIM 연계율",
    ("GOV-04", "R2 Real-time synced"): "R2 실시간 동기화율",
    ("GOV-04", "R3 Simulation decisions"): "R3 시뮬레이션 활용률",
    ("GOV-05", "Checklist attainment"): "점검표 달성률",
    ("GOV-06", "R1 Online processing"): "R1 온라인 처리율",
    ("GOV-06", "R2 On-time processing"): "R2 기한 내 처리율",
    ("GOV-06", "R3 User satisfaction"): "R3 이용자 만족도",
    ("GOV-07", "R1 Data-driven decisions"): "R1 데이터 기반 의사결정률",
    ("GOV-07", "R2 AI models in production"): "R2 AI 모델 운영률",
    ("GOV-07", "R3 AI accuracy"): "R3 AI 예측 정확도",
    ("GOV-08", "ESG score (E 0.4 / S 0.3 / G 0.3)"): "ESG 점수 (E 0.4 / S 0.3 / G 0.3)",
    ("GOV-08", "Disclosure rate"): "공시율",
    ("ENE-01", "EUI"): "EUI",
    ("ENE-02", "Energy savings rate"): "에너지 절감률",
    ("ENE-03", "Data collection rate"): "데이터 수집률",
    ("ENE-04", "R1 EMS-linked"): "R1 EMS 연동률",
    ("ENE-04", "R2 Alarms resolved"): "R2 이상경보 기한 내 조치율",
    ("ENE-04", "R3 Reports issued"): "R3 리포트 발행률",
    ("ENE-05", "Load reduction"): "피크부하 감축량",
    ("ENE-06", "Renewable share"): "재생에너지 비율",
    ("ENE-07", "Emission intensity"): "배출 원단위",
    ("ENE-08", "Net-zero achievement"): "넷제로 달성률",
    ("ENE-09", "Forecast accuracy"): "예측 정확도",
    ("ENE-09", "Optimization savings"): "최적화 절감률",
    ("ENE-10", "Non-vulnerable households"): "비취약 가구 비율",
    ("ENE-10", "Energy cost burden"): "에너지 비용부담률",
    ("INF-01", "R1 BAS-linked"): "R1 BAS 연동률",
    ("INF-01", "R2 Auto-control hours"): "R2 자동제어 운영률",
    ("INF-02", "Setpoint compliance"): "쾌적 기준 유지율",
    ("INF-02", "HVAC efficiency (COP)"): "공조 효율(COP)",
    ("INF-03", "R1 Auto-control rate"): "R1 자동제어 적용률",
    ("INF-03", "R2 Illuminance compliance"): "R2 기준조도 충족률",
    ("INF-04", "Water savings"): "물 절감률",
    ("INF-04", "Per-capita water use"): "1인당 물사용량",
    ("INF-05", "R1 Proper treatment"): "R1 적정 처리율",
    ("INF-05", "R2 Recycling"): "R2 재활용률",
    ("INF-06", "Bandwidth"): "대역폭",
    ("INF-06", "Latency"): "지연시간",
    ("INF-07", "Data system availability"): "데이터 시스템 가용률",
    ("INF-07", "Storage headroom"): "저장 여유율",
    ("INF-07", "Processing success"): "처리 성공률",
    ("INF-08", "Predictive accuracy"): "예측 정확도",
    ("INF-08", "Failure reduction"): "고장 감소율",
    ("INF-09", "Asset condition"): "자산 상태",
    ("INF-09", "Life cycle cost"): "생애주기비용(LCC)",
    ("INF-10", "R1 Sync rate"): "R1 실시간 동기화율",
    ("INF-10", "R2 Model fidelity"): "R2 모델 일치율",
    ("INF-11", "Physical infra availability"): "물리 인프라 가용률",
    ("INF-11", "MTTR"): "평균 복구시간(MTTR)",
    ("LIV-01", "IAQ compliance"): "공기질 기준 충족률",
    ("LIV-02", "R1 CO2 compliance"): "R1 CO₂ 기준 충족률",
    ("LIV-02", "R2 Ventilation recovery"): "R2 환기 회복률",
    ("LIV-03", "IEQ sub-scores"): "IEQ 세부 점수",
    ("LIV-04", "R1 Water quality compliance"): "R1 수질 적합률",
    ("LIV-04", "R2 Accessibility"): "R2 접근성",
    ("LIV-05", "Sanitation satisfaction"): "위생 만족도",
    ("LIV-05", "Cleaning compliance"): "청소 이행률",
    ("LIV-06", "R1 Touchless use rate"): "R1 비접촉 이용률",
    ("LIV-06", "R2 Touchless coverage"): "R2 비접촉 적용률",
    ("LIV-07", "User satisfaction"): "사용자 만족도",
    ("LIV-07", "Complaint resolution"): "민원 기한 내 처리율",
    ("LIV-08", "Well-being sub-scores"): "웰빙 세부 점수",
    ("LIV-09", "Perceived productivity"): "체감 생산성",
    ("LIV-09", "Productivity gain"): "생산성 향상률",
    ("LIV-10", "Circadian lighting compliance"): "생체리듬 조명 충족률",
    ("LIV-10", "Lighting satisfaction"): "조명 만족도",
    ("LIV-11", "Noise compliance"): "소음 기준 충족률",
    ("LIV-12", "Thermal comfort compliance"): "열쾌적 충족률",
    ("SAF-01", "Detection rate"): "감지율",
    ("SAF-01", "Avg response time"): "평균 대응시간",
    ("SAF-02", "Response success"): "목표시간 내 대응률",
    ("SAF-02", "Avg response time"): "평균 대응시간",
    ("SAF-03", "R1 Auth success"): "R1 인증 성공률",
    ("SAF-03", "R2 Unauthorized blocked"): "R2 비인가 접근 차단율",
    ("SAF-04", "Coverage rate"): "감시 범위율",
    ("SAF-04", "CCTV uptime"): "CCTV 가동률",
    ("SAF-05", "Count accuracy"): "집계 정확도",
    ("SAF-06", "Call resolution"): "호출 처리율",
    ("SAF-06", "Avg handling time"): "평균 처리시간",
    ("SAF-07", "Avg incident response"): "평균 사고 대응시간",
    ("SAF-08", "Risk matrix"): "위험도 매트릭스",
    ("SAF-09", "Security detection rate"): "보안 이벤트 탐지율",
    ("SAF-10", "Life-safety availability"): "생명안전 설비 가용률",
    ("SAF-10", "Emergency power autonomy"): "비상전원 지속시간",
    ("SAF-10", "Drill rate"): "훈련 실시율",
    ("SAF-11", "R1 RTO achievement"): "R1 RTO 달성률",
    ("SAF-11", "R2 RPO achievement"): "R2 RPO 달성률",
    ("SAF-12", "Prediction quality"): "예측 품질",
    ("MOB-01", "Guidance accuracy"): "안내 정확도",
    ("MOB-02", "EV-capable ratio"): "EV 충전면 비율",
    ("MOB-03", "Avg wait time"): "평균 대기시간",
    ("MOB-03", "Transport efficiency"): "수송효율",
    ("MOB-04", "Escalator uptime"): "에스컬레이터 가동률",
    ("MOB-05", "Congestion"): "혼잡도",
    ("MOB-05", "Travel speed"): "통행속도",
    ("MOB-06", "R1 Accessibility facilities"): "R1 접근성 시설 충족률",
    ("MOB-06", "R2 Support usage"): "R2 이동지원 이용률",
    ("MOB-07", "Sustainable mode share"): "지속가능 교통 분담률",
    ("MOB-08", "Stops within walking range"): "도보권 정류장 수",
    ("MOB-08", "Average walk distance"): "평균 도보거리",
    ("MOB-09", "Available units"): "가용 대수",
    ("MOB-10", "MaaS link rate"): "MaaS 연계율",
    ("MOB-11", "Bicycle parking bays"): "자전거 주차면",
    ("MOB-12", "Transport carbon emissions"): "교통 탄소배출량",
}

# 세부 점수 항목 이름(한국어)
KO_ITEM = {
    "E": "E", "S": "S", "G": "G",
    "IAQ": "공기질", "Thermal": "열쾌적", "Lighting": "조명", "Acoustic": "소음", "Satisfaction": "만족도",
    "Health/comfort": "건강·쾌적", "Safety": "안전감", "Convenience": "편의성",
}

FIELD_KEYS = ("num", "den", "target", "actual", "a", "b", "total", "count", "down", "n", "scale", "est",
              "likelihood", "impact", "tp", "tn", "fp", "fn")


def norm(s):
    return " ".join(str(s).lower().split())


def resolve(kid, ref, en):
    """측정지표가 가리키는 항목 -> {"in": 입력키} | {"sec": [산출] 번호} | {"c": 상수} | {"sum": [...]}"""
    if isinstance(ref, (int, float)):
        return {"c": ref}
    if isinstance(ref, list):
        return {"sum": [resolve(kid, r, en) for r in ref]}
    if ref.startswith("[calc] "):
        lab = norm(ref[len("[calc] "):])
        for i, sec in enumerate(en.get("sec", [])):
            if norm(sec[0]) == lab:
                return {"sec": i}
        raise KeyError(f"{kid}: [산출] {ref!r} 없음")
    inputs = en["inputs"]
    for exact in (True, False):
        for inp in inputs:
            lab = norm(inp[1])
            if (lab == norm(ref)) if exact else lab.startswith(norm(ref)):
                return {"in": inp[0]}
    raise KeyError(f"{kid}: 입력 {ref!r} 없음; 있는 것 {[i[1] for i in inputs]}")


def build_spec():
    en_by = {k["id"]: k for k in EN.K}
    ko_ids = [k["id"] for k in KO.K]
    assert list(M) == ko_ids, "대시보드 측정지표의 KPI 순서가 카탈로그와 다르다"
    spec = {}
    for kid, (tpl, measures) in M.items():
        en = en_by[kid]
        out = []
        for m in measures:
            item = {"k": m["k"], "w": round(m.get("w", 1.0), 6),
                    "label": {"ko": KO_LABEL[(kid, m["label"])], "en": m["label"]}}
            if "dir" in m:
                item["dir"] = m["dir"]
            for f in FIELD_KEYS:
                if f in m:
                    item[f] = resolve(kid, m[f], en)
            if m["k"] == "scores":
                item["items"] = [{"label": {"ko": KO_ITEM[nm], "en": nm}, "f": resolve(kid, f, en), "w": wt}
                                 for nm, f, wt in m["items"]]
            if m["k"] == "risk":
                # v3부터 최대 위험점수를 입력으로 받는다 (100-(위험도-1)/(최대-1)×100)
                item["max"] = resolve(kid, "Max risk score", en)
            out.append(item)
        spec[kid] = {"tpl": tpl, "measures": out}
    return spec


def build_text():
    spec = build_spec()
    lines = [
        "// AUTO-GENERATED by gen_dashboards.py from dashboard_measures.py — do not edit by hand.",
        f"// KPI dashboard definition: template (T1~T4) and measures of each KPI, tool {KO.VERSION} ({KO.VERSION_DATE}).",
        "// Field refs: {in: input key} | {sec: [calc] index} | {c: constant} | {sum: [refs]}.",
        "(function (root, factory) {",
        "  if (typeof module === 'object' && module.exports) module.exports = factory();",
        "  else root.KPIDashSpec = factory();",
        "}(typeof self !== 'undefined' ? self : this, function () {",
        "  'use strict';",
        f"  var TEMPLATES = {json.dumps(TEMPLATES, ensure_ascii=False)};",
        "  var KPIS = {",
    ]
    rows = [f"    {json.dumps(kid)}: {json.dumps(v, ensure_ascii=False)}" for kid, v in spec.items()]
    lines.append(",\n".join(rows))
    lines += ["  };", "  return { TEMPLATES: TEMPLATES, KPIS: KPIS };", "}));", ""]
    return "\n".join(lines)


def main():
    text = build_text()
    if "--check" in sys.argv:
        with open(OUT, encoding="utf-8") as f:
            same = f.read() == text
        print("dashspec.js", "최신" if same else "다름")
        sys.exit(0 if same else 1)
    with open(OUT, "w", encoding="utf-8", newline="\n") as f:
        f.write(text)
    n = sum(len(v["measures"]) for v in build_spec().values())
    print(f"Wrote {OUT}\nKPIs: {len(M)} | measures: {n}")


if __name__ == "__main__":
    main()
