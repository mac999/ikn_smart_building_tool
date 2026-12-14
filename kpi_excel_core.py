# -*- coding: utf-8 -*-
"""
인도네시아 스마트빌딩 KPI 평가도구 — 엑셀 생성 공용 코드 (한국어·영문 공통)

build_kpi_excel.py(한국어)·build_kpi_excel_en.py(영문)가 KPI 정의(K, ROLES, DOMAINS)를 넘기면
이 모듈이 엑셀 파일을 만든다. v3(2026-09-17, Excel 에서 직접 고친 파일)를 셀 단위로 재현한 뒤
검토 항목을 반영한 것이 v4 이며, v3 와 달라진 셀이 의도한 변경뿐인지는 tests/01_compare_excel.py 가 확인한다.

KPI 정의(K)의 항목
    id, name, mand(의무/권고), typ(유지/고도화/신규), formula(표시용 계산식 문구)
    inputs   [(key, 라벨, 기본값 또는 Link, 단위)]
    sec      [(라벨, 식, 단위)]            [산출] 행
    expr     달성점수 식. {key} 는 입력 셀, AREA 는 설정의 연면적
    denoms   [(key, 라벨)]                 0이면 '분모 0' 경고를 내는 입력
    stage    6.2 이행 단계(1·2·3)
    bgc      True 면 BGC 등급 산정용(GOV-05) — 성과 점수에 합산하지 않음
    na_if    원칙 ⑫ 분모 사건 0건 조건 (참이면 N/A)
    noratio  [(분자, 분모)]                '분자 > 분모' 점검에서 뺄 쌍
    nocap    [(분자, 분모)]                0~100 상한을 걸지 않을 (분자/분모×100) 항
    extra_warn [(조건식, 문구)]            추가 점검
    int_range  {key: (최소, 최대)}         정수 범위로 입력을 제한할 항목 (SAF-08 1~5점 척도)
"""
import os
import re
import warnings
from collections import OrderedDict

import openpyxl
from openpyxl.cell.cell import MergedCell
from openpyxl.chart import BarChart, RadarChart, Reference
from openpyxl.formatting.rule import ColorScaleRule, Rule
from openpyxl.styles import Alignment, Border, Font, PatternFill, Protection, Side
from openpyxl.styles.differential import DifferentialStyle
from openpyxl.worksheet.datavalidation import DataValidation

warnings.filterwarnings("ignore", category=DeprecationWarning)


class Link:
    """다른 셀에서 값을 가져오는 입력 항목.
    Link("SET", "B4")            설정 시트 셀
    Link("KPI", "ENE-01", key=)  같은 도메인 시트의 앞선 KPI 입력값
    Link("KPI", "ENE-01", sec=)  앞선 KPI 의 [산출] 값 (0부터 순번)
    Link("SELF", key=)           같은 KPI 의 앞선 입력값
    """
    def __init__(self, kind, ref=None, key=None, sec=None):
        self.kind, self.ref, self.key, self.sec = kind, ref, key, sec

    def __repr__(self):
        args = [repr(self.kind)] + ([repr(self.ref)] if self.ref is not None else [])
        args += [f"key={self.key!r}"] if self.key is not None else []
        args += [f"sec={self.sec!r}"] if self.sec is not None else []
        return "Link(" + ", ".join(args) + ")"


NAVY = "1F3A5F"; BLUE = "2E5E8C"; LBLUE = "DCE6F1"; VLBLUE = "EEF4FA"
GOLD = "C9A227"; GREEN = "2E7D32"; GREY = "F2F2F2"; INPUTF = "FFF7D6"; LINKF = "DDEBF7"
thin = Side(style="thin", color="BFBFBF")
border = Border(left=thin, right=thin, top=thin, bottom=thin)
UNLOCK = Protection(locked=False)


def fill(c):
    return PatternFill("solid", fgColor=c)


# 설정 시트의 셀 위치 (웹앱 gen_catalog.py 도 같은 위치를 쓴다)
SETTING_CELLS = {"name": "B2", "area": "B3", "occupants": "B4", "year": "B5", "parking": "B6",
                 "w_mand": "B8", "w_rec": "B9", "utama": "B11", "madya": "B12", "pratama": "B13",
                 "stage": "B15", "bgc_mandatory": "B16"}

S = {
 "ko": dict(
  font="맑은 고딕", settings="설정", overview="개요",
  apply="평가 적용 여부", apply_opts=("적용", "제외"), apply_desc="적용 / 제외(해당 없음) 선택",
  heads=["입력 항목", "값", "단위", "설명/구분", "점검 결과"],
  formula="계산식(M)", calc="[산출]", score="✔ 달성점수 (0~100)", pts="점", na_calc="계산불가",
  d_input="사용자 입력(실측)", d_param="기준·목표값 (조정 가능)", d_ref="참고 입력(점수 미반영)", d_link="자동 연계: ",
  d_calc="자동 계산", weight="가중치 ",
  w_div0="⚠ 분모 0: [{}] 확인. ", w_ratio="⚠ 확인: [{}] > [{}]. ", w_area="⚠ 분모 0: [설정 › 연면적] 확인. ",
  w_partial="⚠ 일부 실측값 미입력 — 빈 칸은 0으로 계산됩니다. ",
  s_excl="— 평가 제외(N/A)", s_miss="— 미입력 (평가 미완료)", s_zero="ℹ 결과 0점: 입력값 확인", s_ok="✔ 정상",
  s_stage="— 이행 {}단계 KPI (현재 평가 단계 밖, 자동 제외)", s_event="ℹ 분모 사건 0건 — 평가 제외 (원칙 ⑫)",
  s_bgc="✔ BGC 등급 산정용 — 성과 점수에 합산하지 않음", stage_tag="{}단계", yes_no=("예", "아니오"),
  dom_title="{} 분야 KPI 입력·계산", dom_score="도메인 점수", wavg="가중 평균(0-100)", grade="등급",
  dom_d2='="평가 KPI: "&COUNT(H5:H600)&"개 / 제외: "&SUM(M5:M600)&" / 미입력: "&SUM(L5:L600)&" / 경고: "&SUM(J5:J600)&"건"',
  g_u="Utama (최상)", g_m="Madya (중간)", g_p="Pratama (기본)", g_below="등급 미달", g_none="평가 대상 없음",
  g_missing="  ※ 미입력 ", g_cnt="개",
  set_title="⚙  평가 설정 및 건물 기본정보",
  set_rows=[
   ("건물명", "데모 스마트빌딩 (Nusantara Tower A)", "(평가 대상 건물명 입력)", "평가 대상 건물명"),
   ("연면적 (m²)", 25000, None, "EUI·탄소 원단위 계산에 자동 연계"),
   ("평균 재실자 수 (명)", 1200, None, "INF-04 물사용·LIV-04 음용수 접근성에 자동 연계"),
   ("평가연도", 2026, None, "성능 평가 기준연도"),
   ("총 주차면 수 (면)", 500, None, "MOB-01·02 주차 지표에 자동 연계"),
   ("── 점수/등급 설정 ──", "", "", "아래 값 조정으로 가중·등급 기준 보정 가능"),
   ("의무(Mandatory) KPI 가중치", 1.5, 1.5, "의무 지표는 권고보다 높은 가중(보고서 6.3.1)"),
   ("권고(Recommended) KPI 가중치", 1.0, 1.0, "권고/신규 지표 가중치"),
   ("", "", "", ""),
   ("Utama 등급 기준 (%)", 80, 80, "≥ 80% → Utama(최상) — BGC 등급·성과 등급 공통 구간"),
   ("Madya 등급 기준 (%)", 60, 60, "60% ≤ 점수 < 80% → Madya(중간)"),
   ("Pratama 등급 기준 (%)", 40, 40, "40% ≤ 점수 < 60% → Pratama(기본), 40% 미만 → 등급 미달 (SE No.22/2024)"),
   ("── 이행 단계·가중 적용 ──", "", "", "보고서 6.2 단계별 이행 로드맵·6.3.1 원칙 ⑪"),
   ("평가 이행 단계 (1·2·3)", 3, 3, "1단계: 의무 19개+안전 신규 3개(22) / 2단계: +권고 고도화 21개·신규 7개(누적 50) / 3단계: 전체 65개. 단계 밖 KPI는 자동 제외"),
   ("BGC 의무 적용 대상 건물 (예/아니오)", "예", "예", "‘아니오’면 의무 KPI에도 권고 가중치 적용 (보고서 6.3.1)"),
  ],
  set_notes=["※ 노란색 셀은 사용자 입력값, 파란색 셀은 다른 셀에서 자동으로 가져오는 값입니다. 목표값·가중치·등급 기준은 보고서상 '초기값'(6.3.3)으로 건물 유형/정책에 맞춰 조정하십시오.",
             "※ 수식 보호를 위해 시트가 잠겨 있습니다(암호 없음). 구조 수정이 필요하면 [검토] › [시트 보호 해제]."],
  ov_title="인도네시아 스마트빌딩 KPI 스코어 · 성숙도 평가",
  ov_sub="Indonesia Smart Building KPI Scorecard  ·  PUPR No.10/2023(BGC) · SE No.22/SE/M/2024 · GBCI Greenship · OIKN 기반 · 6개 도메인 65개 KPI (의무 19 · 권고 46)",
  ov_info='="평가 대상: "&설정!$B$2&"   |   연면적: "&TEXT(설정!$B$3,"#,##0")&" m²   |   평가연도: "&설정!$B$5&"   |   이행 단계: "&설정!$B$15&"단계   |   도구 버전: {ver}"',
  ver_fmt="{} ({}, 보고서 v2 기준)",
  ov_score="성과 SCORE", ov_grade="성과 등급", ov_meaning="등급 병기 및 의미", g_incomplete="미완료", g_noapp="평가 대상 없음",
  ov_bgc="BGC 등급 (GOV-05)", bgc_none="미산정", bgc_below="구간 외",
  bgc_lbl="BGC ", perf_lbl=" / 성과 ",
  m_u="운영 성과 우수", m_m="운영 성과 일부 달성, 부분 개선 필요",
  m_p="성과 측정 초기 단계, 개선 필요", m_b="성과 기준 미달, 우선 개선 필요",
  m_inc='"평가 미완료: 미입력 KPI "&{n}&"개 — 현재 이행 단계의 적용 대상 KPI를 모두 입력해야 성과 등급이 확정됩니다."',
  m_none="평가 대상 KPI가 없습니다 — [설정]의 이행 단계와 각 KPI의 '평가 적용 여부'를 확인하십시오.",
  ov_table="■ 도메인별 성과 요약",
  ov_heads=["도메인", "점수(0-100)", "등급", "평가 KPI", "제외", "미입력", "경고", "가중치 비중(%)", "비고"],
  ov_total="종합", ov_total_note="GOV-05 제외(BGC 등급 전용)",
  dom_desc={"거버넌스": "통합운영·보안·데이터/AI·ESG", "에너지": "EUI·재생·탄소·넷제로",
            "인프라": "설비자동화·물·폐기물·회복탄력성", "생활": "공기질·열쾌적·웰빙·소음",
            "안전": "화재·출입·CCTV·BCM·생명안전", "모빌리티": "주차·EV·수직이동·MaaS·탄소"},
  radar="도메인별 성과 프로파일", bar="도메인별 달성점수",
  guide_title="■ 사용 안내 및 점수 산정 방식",
  guide=[
   "1. [설정]에서 건물 기본정보(연면적·재실자·총 주차면), 평가 이행 단계(1·2·3), BGC 의무 적용 대상 여부, 가중치·등급 기준을 확인합니다.",
   "2. 각 도메인 시트의 노란색 셀에 실측값을 입력합니다. 파란색 셀은 다른 셀에서 자동으로 가져오는 값이라 수정할 수 없습니다.",
   "3. 현재 이행 단계 밖의 KPI는 자동 제외되고, 건물 용도상 해당하지 않는 KPI는 '평가 적용 여부'를 '제외'로 바꾸면 점수·가중치 합계에서 빠집니다.",
   "4. 실측값을 입력하지 않은 적용 대상 KPI는 '미입력'으로 표시되고, 미입력이 남아 있으면 성과 등급은 '미완료'입니다(원칙 ⑪). 사고·장애 등 분모 사건이 0건이면 해당 지표를 빼고 산정합니다(원칙 ⑫).",
   "5. 달성점수(0~100)는 보고서 5.2 명세서와 6.3.1 공통 원칙으로 환산합니다. 목표 기반 지표는 실측/목표 또는 목표/실측, 가중치가 없는 복수 지표는 동일 가중이며 비율 항목은 각각 0~100으로 제한됩니다.",
   "6. 도메인 점수 = Σ(KPI 점수 × 가중치) / Σ가중치.  의무 KPI 가중 1.5, 권고 1.0. BGC 의무 적용 대상이 아니면 모든 KPI에 권고 가중.",
   "7. 성과 SCORE = GOV-05를 제외한 적용 KPI의 Σ(점수 × 가중치) / Σ가중치. 도메인별 실제 반영 비중은 표의 '가중치 비중(%)'입니다.",
   "8. 등급 병기(보고서 6.3.2): BGC 등급은 GOV-05(SE 22/2024 점검표 취득 백분율), 성과 등급은 성과 SCORE로 산정하며 두 등급은 서로 대체하지 않습니다. 구간: Utama ≥ 80%, Madya 60~80%, Pratama 40~60%, 40% 미만 등급 미달.",
   "9. 점검 결과(E열): ⚠ 경고(분모 0·분자>분모 — 경고 수에 집계) · ℹ 참고(결과 0점·사건 0건) · ✔ 정상.",
  ],
  ov_map="■ 보고서 v2 맵핑 결과(참고): 완전충족 20개(31%) · 부분충족 30개(46%) · 미충족 15개(23%) — 총 65개 KPI (의무 19 · 권고 46)",
  dv_title="입력 오류", dv_msg="0 이상의 숫자를 입력하세요.", dv_pct="0~100 사이 숫자를 입력하세요.",
  dv_int="{}~{} 사이 정수를 입력하세요.", col_b=16,
 ),
 "en": dict(
  font="Arial", settings="Settings", overview="Overview",
  apply="Include in assessment", apply_opts=("Apply", "Exclude"), apply_desc="Apply / Exclude (not applicable)",
  heads=["Input Item", "Value", "Unit", "Description / Type", "Check result"],
  formula="Formula (M)", calc="[calc]", score="✔ Achievement Score (0~100)", pts="pts", na_calc="n/a",
  d_input="User input (measured)", d_param="Target / reference (adjustable)", d_ref="Reference only (not scored)", d_link="Auto-linked: ",
  d_calc="Auto-calculated", weight="Weight: ",
  w_div0="⚠ Div-0: check [{}]. ", w_ratio="⚠ Check: [{}] > [{}]. ", w_area="⚠ Div-0: check [Settings › GFA]. ",
  w_partial="⚠ Some measured inputs are blank — blanks are scored as 0. ",
  s_excl="— Excluded (N/A)", s_miss="— Missing (assessment incomplete)", s_zero="ℹ Result 0: check inputs", s_ok="✔ OK",
  s_stage="— Stage {} KPI (beyond current stage, auto-excluded)", s_event="ℹ No denominator events — excluded (principle ⑫)",
  s_bgc="✔ Used for the BGC grade — not added to the performance score", stage_tag="Stage {}", yes_no=("Yes", "No"),
  dom_title="{} Domain — KPI Input & Calculation", dom_score="Domain Score", wavg="Weighted Avg (0-100)", grade="Grade",
  dom_d2='="Scored KPIs: "&COUNT(H5:H600)&"  /  Excluded: "&SUM(M5:M600)&"  /  Missing: "&SUM(L5:L600)&"  /  Warnings: "&SUM(J5:J600)',
  g_u="Utama (Highest)", g_m="Madya (Middle)", g_p="Pratama (Basic)", g_below="Below Grade", g_none="No KPIs scored",
  g_missing="  ※ Missing ", g_cnt="",
  set_title="⚙  Assessment Settings & Building Information",
  set_rows=[
   ("Building Name", "Demo Smart Building (Nusantara Tower A)", "(enter building name)", "Assessment target building name"),
   ("Gross Floor Area (m²)", 25000, None, "Auto-linked to EUI & carbon intensity"),
   ("Average Occupants (persons)", 1200, None, "Auto-linked to INF-04 water use & LIV-04 drinking water access"),
   ("Assessment Year", 2026, None, "Performance assessment base year"),
   ("Total Parking Bays (bays)", 500, None, "Auto-linked to MOB-01·02"),
   ("── Score / Grade Settings ──", "", "", "Adjust weights & grade thresholds below"),
   ("Mandatory KPI Weight", 1.5, 1.5, "Mandatory indicators weighted higher (report 6.3.1)"),
   ("Recommended KPI Weight", 1.0, 1.0, "Weight for recommended / new indicators"),
   ("", "", "", ""),
   ("Utama Grade Threshold (%)", 80, 80, "≥ 80% → Utama (highest) — shared by BGC and performance grades"),
   ("Madya Grade Threshold (%)", 60, 60, "60% ≤ score < 80% → Madya (middle)"),
   ("Pratama Grade Threshold (%)", 40, 40, "40% ≤ score < 60% → Pratama (basic); below 40% → Below Grade (SE No.22/2024)"),
   ("── Implementation Stage & Weighting ──", "", "", "Report 6.2 roadmap · 6.3.1 principle ⑪"),
   ("Implementation Stage (1·2·3)", 3, 3, "Stage 1: 19 mandatory + 3 new safety (22) / Stage 2: + 21 recommended-enhance & 7 new (50 cumulative) / Stage 3: all 65. KPIs beyond the stage are auto-excluded"),
   ("Subject to Mandatory BGC (Yes/No)", "Yes", "Yes", "'No' applies the recommended weight to mandatory KPIs as well (report 6.3.1)"),
  ],
  set_notes=["※ Yellow cells are user inputs; blue cells are auto-linked from other cells. Targets, weights and grade thresholds are initial values per the report (6.3.3) — adjust to building type / policy.",
             "※ Sheets are protected to keep formulas safe (no password). To change structure: Review › Unprotect Sheet."],
  ov_title="Indonesia Smart Building KPI Score & Maturity Assessment",
  ov_sub="Indonesia Smart Building KPI Scorecard  ·  Based on PUPR No.10/2023 (BGC) · SE No.22/2024 · GBCI Greenship · OIKN  ·  6 domains, 65 KPIs",
  ov_info='="Target: "&Settings!$B$2&"   |   GFA: "&TEXT(Settings!$B$3,"#,##0")&" m²   |   Year: "&Settings!$B$5&"   |   Stage: "&Settings!$B$15&"   |   Tool version: {ver}"',
  ver_fmt="{} ({}, report v2)",
  ov_score="Performance SCORE", ov_grade="Performance Grade", ov_meaning="Dual Grade & Meaning", g_incomplete="Incomplete", g_noapp="No applicable KPI",
  ov_bgc="BGC Grade (GOV-05)", bgc_none="Not rated", bgc_below="Outside bands",
  bgc_lbl="BGC ", perf_lbl=" / Performance ",
  m_u="Excellent operational performance", m_m="Partial performance achieved, some improvement needed",
  m_p="Early stage of performance measurement, improvement needed", m_b="Below performance threshold, priority improvement needed",
  m_inc='"Assessment incomplete: "&{n}&" KPI(s) missing — enter all applicable KPIs of the current stage to confirm the performance grade."',
  m_none="No applicable KPI — check the implementation stage in [Settings] and each KPI's Apply/Exclude setting.",
  ov_table="■ Domain Performance Summary",
  ov_heads=["Domain", "Score (0-100)", "Grade", "Scored", "Excluded", "Missing", "Warnings", "Weight share (%)", "Note"],
  ov_total="Overall", ov_total_note="GOV-05 excluded (BGC grade only)",
  dom_desc={"Governance": "Integrated ops · security · data/AI · ESG", "Energy": "EUI · renewables · carbon · net-zero",
            "Infrastructure": "Automation · water · waste · resilience", "Living": "Air quality · thermal comfort · well-being · acoustics",
            "Safety": "Fire · access · CCTV · BCM · life safety", "Mobility": "Parking · EV · vertical transport · MaaS · carbon"},
  radar="Domain Performance Profile", bar="Domain Achievement Scores",
  guide_title="■ How to Use & Scoring Method",
  guide=[
   "1. In [Settings], review building info (GFA, occupants, parking bays), implementation stage (1/2/3), whether mandatory BGC applies, weights and grade thresholds.",
   "2. Enter measured values in the yellow cells of each domain sheet. Blue cells are auto-linked from other cells and cannot be edited.",
   "3. KPIs beyond the current stage are auto-excluded; set 'Include in assessment' to 'Exclude' for KPIs that do not apply to the building.",
   "4. Applicable KPIs with no input show 'Missing'; while any remain, the performance grade is 'Incomplete' (principle ⑪). Metrics whose denominator events (incidents, failures) are zero are dropped (principle ⑫).",
   "5. Achievement scores (0~100) follow report 5.2 specs and 6.3.1 principles: actual/target or target/actual, equal weights where the spec has none, each ratio sub-term capped at 0~100.",
   "6. Domain Score = Σ(KPI score × weight) / Σweight.  Mandatory 1.5, recommended 1.0; if mandatory BGC does not apply, all KPIs use the recommended weight.",
   "7. Performance SCORE = Σ(score × weight) / Σweight over applied KPIs excluding GOV-05. Each domain's effective share is shown as 'Weight share (%)'.",
   "8. Dual grading (report 6.3.2): BGC grade from GOV-05 (SE 22/2024 checklist attainment), performance grade from the Performance SCORE; neither replaces the other. Bands: Utama ≥ 80%, Madya 60~80%, Pratama 40~60%, below 40% Below Grade.",
   "9. Check result (column E): ⚠ warning (div-0, numerator > denominator — counted) · ℹ info (result 0, no events) · ✔ OK.",
  ],
  ov_map="■ Report v2 mapping results (reference): Fully Covered 20 (31%) · Partially Covered 30 (46%) · Gap 15 (23%) — 65 KPIs (19 mandatory · 46 recommended)",
  dv_title="Invalid input", dv_msg="Enter a number ≥ 0.", dv_pct="Enter a number between 0 and 100.",
  dv_int="Enter a whole number between {} and {}.", col_b=24.625,
 ),
}


# (분자/분모×100) 꼴. ×1000 같은 단위 환산식(INF-04 1인당 물사용량)은 비율로 보지 않는다.
RATIO_RE = re.compile(r"\{(\w+)\}/\{(\w+)\}\*100(?!\d)")
TERM_RE = re.compile(r"\(\{(\w+)\}/\{(\w+)\}\*100\)")


def cap_terms(expr, nocap=()):
    """산식 안의 (분자/분모×100) 항목을 각각 0~100으로 제한한다. nocap 에 든 쌍은 그대로 둔다."""
    skip = set(nocap)

    def rep(m):
        if (m.group(1), m.group(2)) in skip:
            return m.group(0)
        return "MIN(100,MAX(0,{%s}/{%s}*100))" % (m.group(1), m.group(2))
    return TERM_RE.sub(rep, expr)


def sub(expr, cellmap, area_ref):
    s = expr
    for k in sorted(cellmap, key=len, reverse=True):
        s = s.replace("{" + k + "}", cellmap[k])
    return s.replace("AREA", area_ref)


def measured_keys(kp, roles):
    """입력 여부(미입력·일부 미입력)를 판단하는 실측 입력 키"""
    return [key for key, _, _, _ in kp["inputs"] if roles[key] == "measured"]


def ratio_pairs(kp, roles):
    """'분자 > 분모' 점검 대상 쌍 (실측·연계 입력끼리만)"""
    skip = set(kp.get("noratio", [])); seen = []
    for a, b in RATIO_RE.findall(kp["expr"]):
        if (a, b) in skip or (a, b) in seen:
            continue
        if roles.get(a) not in ("measured", "link") or roles.get(b) not in ("measured", "link"):
            continue
        seen.append((a, b))
    return seen


def build(data, mode, out_path, layout=None):
    """data: K, ROLES, DOMAINS, LANG, VERSION, VERSION_DATE 를 가진 모듈.  mode: 'demo' | 'template'
    layout 에 dict 를 넘기면 KPI별 셀 위치를 채워 준다(검증 스크립트가 값을 넣고 읽을 때 쓴다):
        layout[kid] = {sheet, header(머리행), apply, inputs{key: 셀}, sec[셀], score, status}"""
    lang = data.LANG
    K, ROLES, DOMAINS = data.K, data.ROLES, data.DOMAINS
    L = S[lang]
    SET = L["settings"]
    YES = L["yes_no"][0]
    W_MAND = f'IF({SET}!$B$16="{YES}",{SET}!$B$8,{SET}!$B$9)'   # BGC 의무 적용 대상이 아니면 권고 가중
    WREF = {"의무": W_MAND, "권고": f"{SET}!$B$9", "Mandatory": W_MAND, "Recommended": f"{SET}!$B$9"}
    STAGE_REF = f"{SET}!$B$15"
    bgc_ref = None
    FN = L["font"]
    EXCL = L["apply_opts"][1]
    ver = L["ver_fmt"].format(data.VERSION, data.VERSION_DATE)

    def F(**kw):
        return Font(name=FN, **kw)

    wb = openpyxl.Workbook()

    # ------------------------------------------------------------ 설정
    cfg = wb.active; cfg.title = SET; cfg.sheet_properties.tabColor = "808080"
    cfg.column_dimensions["A"].width = 34; cfg.column_dimensions["B"].width = 24; cfg.column_dimensions["C"].width = 70
    cfg.merge_cells("A1:C1")
    c = cfg["A1"]; c.value = L["set_title"]; c.font = F(bold=True, size=14, color="FFFFFF"); c.fill = fill(NAVY)
    dv_set = DataValidation(type="decimal", operator="greaterThanOrEqual", formula1="0", allow_blank=True,
                            showErrorMessage=True, errorTitle=L["dv_title"], error=L["dv_msg"])
    dv_pct = DataValidation(type="decimal", operator="between", formula1="0", formula2="100", allow_blank=True,
                            showErrorMessage=True, errorTitle=L["dv_title"], error=L["dv_pct"])
    dv_stage = DataValidation(type="whole", operator="between", formula1="1", formula2="3", allow_blank=False,
                              showErrorMessage=True, errorTitle=L["dv_title"], error="1, 2, 3")
    dv_yn = DataValidation(type="list", formula1='"' + ",".join(L["yes_no"]) + '"', allow_blank=False, showErrorMessage=True)
    cfg.add_data_validation(dv_set); cfg.add_data_validation(dv_pct); cfg.add_data_validation(dv_stage); cfg.add_data_validation(dv_yn)
    assert L["set_rows"][13][0].startswith(("평가 이행", "Implementation")) and len(L["set_rows"]) == 15
    for i, (label, demo, tmpl, desc) in enumerate(L["set_rows"]):
        r = 2 + i
        val = demo if mode == "demo" else tmpl
        cfg.cell(r, 1, label or None).font = F(bold=True)
        if label and not label.startswith("──"):
            b = cfg.cell(r, 2, val); b.fill = fill(INPUTF); b.border = border; b.protection = UNLOCK; b.font = F()
            if r in (11, 12, 13):
                dv_pct.add(b.coordinate)
            elif r == 15:
                dv_stage.add(b.coordinate); b.alignment = Alignment("center", "center")
            elif r == 16:
                dv_yn.add(b.coordinate); b.alignment = Alignment("center", "center")
            elif r != 2:
                dv_set.add(b.coordinate)
        cfg.cell(r, 3, desc or None).font = F(italic=True, size=9, color="808080")
        cfg.cell(r, 3).alignment = Alignment("left", "center", wrap_text=True)
    for i, n in enumerate(L["set_notes"]):
        cfg.cell(18 + i, 1, n).font = F(italic=True, size=9, color="C00000")

    groups = OrderedDict((code, []) for _, code, _ in DOMAINS)
    for k in K:
        groups[k["id"][:3]].append(k)

    # ------------------------------------------------------------ 도메인 시트
    for dname, code, color in DOMAINS:
        ws = wb.create_sheet(dname); ws.sheet_properties.tabColor = color
        for col, w in {"A": 38, "B": L["col_b"], "C": 13, "D": 30, "E": 46}.items():
            ws.column_dimensions[col].width = w
        for col in "GHIJKLM":
            ws.column_dimensions[col].hidden = True
        dv_num = DataValidation(type="decimal", operator="greaterThanOrEqual", formula1="0", allow_blank=True,
                                showErrorMessage=True, errorTitle=L["dv_title"], error=L["dv_msg"])
        dv_list = DataValidation(type="list", formula1='"' + ",".join(L["apply_opts"]) + '"', allow_blank=False,
                                 showErrorMessage=True)
        ws.add_data_validation(dv_num); ws.add_data_validation(dv_list)
        dv_int = {}   # (최소, 최대) -> 정수 범위 검증

        ws.merge_cells("A1:E1")
        c = ws["A1"]; c.value = L["dom_title"].format(dname); c.font = F(bold=True, size=13, color="FFFFFF"); c.fill = fill(color)
        ws.merge_cells("A2:A3"); ws["A2"] = L["dom_score"]
        ws["A2"].font = F(bold=True, size=11); ws["A2"].alignment = Alignment("center", "center"); ws["A2"].fill = fill(LBLUE)
        ws.merge_cells("B2:B3"); ws["B2"].font = F(bold=True, size=22, color=color)
        ws["B2"].alignment = Alignment("center", "center"); ws["B2"].fill = fill(VLBLUE)
        ws["C2"] = L["wavg"]; ws["C2"].font = F(size=9, italic=True)
        ws["C3"] = L["grade"]; ws["C3"].font = F(size=9, italic=True)
        ws.merge_cells("D2:E2"); ws.merge_cells("D3:E3")
        ws["D2"] = L["dom_d2"]; ws["D2"].font = F(size=10)

        row = 5
        registry = {}      # (id,'key',k) / (id,'sec',i) -> ($B$r, 라벨)
        score_cells = []
        for kp in groups[code]:
            kid = kp["id"]; roles = ROLES[kid]
            header_row = row
            ws.merge_cells(f"A{row}:E{row}")
            h = ws.cell(row, 1, f"▣ {kid} · {kp['name']}    [{kp['mand']} · {kp['typ']} · {L['stage_tag'].format(kp['stage'])}]")
            h.font = F(bold=True, size=11, color="FFFFFF"); h.fill = fill(color); h.alignment = Alignment("left", "center")
            row += 1
            ws.merge_cells(f"A{row}:E{row}")
            fc = ws.cell(row, 1, f"  {L['formula']}:  " + kp["formula"])
            fc.font = F(italic=True, size=9, color="404040"); fc.fill = fill(GREY)
            fc.alignment = Alignment("left", "center", wrap_text=True); ws.row_dimensions[row].height = 30
            row += 1
            for i, t in enumerate(L["heads"]):
                cc = ws.cell(row, 1 + i, t); cc.font = F(bold=True, size=9, color="FFFFFF")
                cc.fill = fill(BLUE); cc.alignment = Alignment("center", "center")
            row += 1
            # 적용 여부
            ws.cell(row, 1, "  " + L["apply"]).font = F(bold=True, color="1F3A5F")
            ap = ws.cell(row, 2, L["apply_opts"][0]); ap.fill = fill(INPUTF); ap.protection = UNLOCK
            ap.font = F(bold=True); ap.alignment = Alignment("center", "center"); dv_list.add(ap.coordinate)
            ws.cell(row, 4, L["apply_desc"]).font = F(size=9, color="808080")
            for cix in range(1, 6): ws.cell(row, cix).border = border
            appl = f"$B${row}"
            row += 1

            # 입력
            cellmap = {}; labels = {}
            for key, label, default, unit in kp["inputs"]:
                ws.cell(row, 1, "  " + label).font = F()
                ic = ws.cell(row, 2); ic.border = border; ic.alignment = Alignment("right", "center")
                role = roles[key]
                if role == "link":
                    lk = default
                    if lk.kind == "SET":
                        ref = f"{SET}!${lk.ref[0]}${lk.ref[1:]}"
                        src = f"{SET} › " + L["set_rows"][int(lk.ref[1:]) - 2][0]
                    elif lk.kind == "SELF":
                        ref = cellmap[lk.key]; src = labels[lk.key]
                    else:
                        rk = (lk.ref, "key", lk.key) if lk.key else (lk.ref, "sec", lk.sec)
                        ref = registry[rk][0]; src = f"{lk.ref} › {registry[rk][1]}"
                    ic.value = "=" + ref; ic.fill = fill(LINKF); ic.font = F(color="1F4E79")
                    desc = L["d_link"] + src
                else:
                    keep = mode == "demo" or role == "param"
                    ic.value = default if keep else None
                    if isinstance(default, (int, float)) and abs(default) >= 1000:
                        ic.number_format = "#,##0"
                    ic.fill = fill(INPUTF); ic.protection = UNLOCK; ic.font = F()
                    rng = kp.get("int_range", {}).get(key)
                    if rng:     # 척도 점수: 범위 안의 정수만 허용
                        if rng not in dv_int:
                            dv_int[rng] = DataValidation(type="whole", operator="between", formula1=str(rng[0]), formula2=str(rng[1]),
                                                         allow_blank=True, showErrorMessage=True, errorTitle=L["dv_title"],
                                                         error=L["dv_int"].format(*rng))
                            ws.add_data_validation(dv_int[rng])
                        dv_int[rng].add(ic.coordinate)
                    elif key != "pmv":
                        dv_num.add(ic.coordinate)
                    desc = {"param": L["d_param"], "ref": L["d_ref"], "measured": L["d_input"]}[role]
                ws.cell(row, 3, unit).alignment = Alignment("center", "center")
                ws.cell(row, 4, desc).font = F(size=9, color="808080")
                for cix in range(1, 6): ws.cell(row, cix).border = border
                cellmap[key] = f"B{row}"; labels[key] = label
                registry[(kid, "key", key)] = (f"$B${row}", label)
                row += 1
            area_ref = f"{SET}!$B$3"
            for i, (label, texpr, unit) in enumerate(kp.get("sec", [])):
                ws.cell(row, 1, f"  ▸ {L['calc']} {label}").font = F(size=9, italic=True, color="555555")
                sc = ws.cell(row, 2, f'=IFERROR(ROUND({sub(texpr, cellmap, area_ref)},2),"{L["na_calc"]}")')
                sc.font = F(italic=True, color="555555"); sc.alignment = Alignment("right", "center")
                sc.number_format = "#,##0.00"
                ws.cell(row, 3, unit).alignment = Alignment("center", "center")
                ws.cell(row, 4, L["d_calc"]).font = F(size=9, color="A0A0A0")
                for cix in range(1, 6): ws.cell(row, cix).border = border
                registry[(kid, "sec", i)] = (f"$B${row}", label)
                row += 1

            # 점수
            measured = [cellmap[k] for k in measured_keys(kp, roles)]
            if measured:
                cnt = "COUNT(" + ",".join(measured) + ")"
            else:  # 실측값이 모두 연계 셀인 KPI(예: ENE-07): 연계값이 0이 아닌 개수로 입력 여부 판단
                cnt = "(" + "+".join(f"({cellmap[k]}<>0)" for k, rl in roles.items() if rl == "link") + ")"
            scr = sub(cap_terms(kp["expr"], kp.get("nocap", ())), cellmap, area_ref)
            ws.cell(row, 1, "  " + L["score"]).font = F(bold=True, color=GREEN)
            s_coord = f"B{row}"
            out_stage = f"{kp['stage']}>{STAGE_REF}"
            na_ev = sub(kp["na_if"], cellmap, area_ref) if kp.get("na_if") else "FALSE"
            sc = ws.cell(row, 2, f'=IF(OR({appl}="{EXCL}",{out_stage}),"N/A",IF({cnt}=0,"",IF({na_ev},"N/A",'
                                 f'IFERROR(ROUND(MIN(100,MAX(0,{scr})),1),0))))')
            sc.font = F(bold=True, size=12, color=GREEN); sc.fill = fill("EAF3EA"); sc.alignment = Alignment("right", "center")
            ws.cell(row, 3, L["pts"]).alignment = Alignment("center", "center")
            ws.cell(row, 4, L["weight"] + kp["mand"]).font = F(size=9)
            score_cells.append(s_coord)
            if layout is not None:
                layout[kid] = {"sheet": dname, "header": header_row, "apply": appl.replace("$", ""), "inputs": dict(cellmap),
                               "sec": [registry[(kid, "sec", i)][0].replace("$", "") for i in range(len(kp.get("sec", [])))],
                               "score": s_coord, "status": f"E{row}"}

            # 점검 (G열 숨김: 경고 문자열 조립)
            parts = []
            for key, _ in kp.get("denoms", []):
                parts.append(f'IF({cellmap[key]}=0,"{L["w_div0"].format(labels[key])}","")')
            if "AREA" in kp["expr"]:
                parts.append(f'IF({area_ref}=0,"{L["w_area"]}","")')
            for a, b in ratio_pairs(kp, roles):
                parts.append(f'IF(AND({cellmap[b]}>0,{cellmap[a]}>{cellmap[b]}),"{L["w_ratio"].format(labels[a], labels[b])}","")')
            for cond, msg in kp.get("extra_warn", []):
                parts.append(f'IF({sub(cond, cellmap, area_ref)},"{msg}. ","")')
            msgs = "&".join(parts) if parts else '""'
            if len(measured) >= 2:  # 실측값을 일부만 넣은 경우 (빈 칸은 0으로 계산됨)
                msgs += f'&IF(AND({cnt}>0,{cnt}<{len(measured)}),"{L["w_partial"]}","")'
            errs = "TRIM(" + msgs + ")"
            ws.cell(row, 7, f"=IFERROR({errs},\"\")")
            ok_txt = L["s_bgc"] if kp.get("bgc") else L["s_ok"]
            wc = ws.cell(row, 5, (f'=IF({appl}="{EXCL}","{L["s_excl"]}",IF({out_stage},"{L["s_stage"].format(kp["stage"])}",'
                                  f'IF({cnt}=0,"{L["s_miss"]}",IF({na_ev},"{L["s_event"]}",'
                                  f'IF(LEN($G${row})>0,$G${row},IF({s_coord}=0,"{L["s_zero"]}","{ok_txt}"))))))'))
            wc.font = F(size=9); wc.alignment = Alignment("left", "center", wrap_text=True)
            for cix in range(1, 6): ws.cell(row, cix).border = border
            # 집계 헬퍼 (숨김). GOV-05(BGC 등급)는 성과 점수·가중치에서 빠지지만 미입력·제외 수에는 집계한다.
            ws.cell(header_row, 10, f'=IF(ISNUMBER(SEARCH("⚠",E{row})),1,0)')
            ws.cell(header_row, 12, f'=IF(AND({appl}<>"{EXCL}",NOT({out_stage}),{cnt}=0),1,0)')
            if kp.get("bgc"):
                bgc_ref = f"'{dname}'!${s_coord[0]}${s_coord[1:]}"
                ws.cell(header_row, 9, 0)
                ws.cell(header_row, 13, f'=IF(OR({appl}="{EXCL}",{out_stage}),1,0)')
            else:
                ws.cell(header_row, 8, f'=IF(ISNUMBER({s_coord}),{s_coord},"")')
                ws.cell(header_row, 9, f"=IF(ISNUMBER({s_coord}),{WREF[kp['mand']]},0)")
                ws.cell(header_row, 13, f'=IF(OR({appl}="{EXCL}",{out_stage}),1,IF(AND({cnt}>0,{na_ev}),1,0))')
            row += 2

        ws["K1"] = "=SUMPRODUCT(H5:H600,I5:I600)"; ws["K2"] = "=SUM(I5:I600)"
        ws["K3"] = "=SUM(L5:L600)"; ws["K4"] = "=SUM(M5:M600)"
        ws["B2"] = '=IF($K$2=0,"-",ROUND($K$1/$K$2,1))'
        ws["D3"] = (f'=IF($K$2=0,"{L["g_none"]}",IF($B$2>={SET}!$B$11,"{L["g_u"]}",IF($B$2>={SET}!$B$12,"{L["g_m"]}",'
                    f'IF($B$2>={SET}!$B$13,"{L["g_p"]}","{L["g_below"]}"))))&IF($K$3>0,"{L["g_missing"]}"&$K$3&"{L["g_cnt"]}","")')
        ws["D3"].font = F(bold=True, size=11, color=GOLD)
        ws.conditional_formatting.add(" ".join(score_cells), ColorScaleRule(
            start_type="num", start_value=0, start_color="F8696B", mid_type="num", mid_value=60, mid_color="FFEB84",
            end_type="num", end_value=100, end_color="63BE7B"))
        warn_rule = Rule(type="containsText", operator="containsText", text="⚠",
                         dxf=DifferentialStyle(fill=PatternFill(bgColor="FDE2E1"), font=Font(color="9C0006")))
        warn_rule.formula = ['NOT(ISERROR(SEARCH("⚠",E5)))']
        ws.conditional_formatting.add("E5:E600", warn_rule)
        ws.freeze_panes = "A4"

    # ------------------------------------------------------------ 개요
    ov = wb.create_sheet(L["overview"], 0); ov.sheet_properties.tabColor = NAVY
    for col, w in {"A": 3, "B": 24, "C": 14, "D": 22, "E": 10, "F": 10, "G": 10, "H": 10, "I": 15, "J": 40}.items():
        ov.column_dimensions[col].width = w
    ov.merge_cells("B2:J2"); c = ov["B2"]; c.value = L["ov_title"]; c.font = F(bold=True, size=16, color="FFFFFF"); c.fill = fill(NAVY)
    ov.merge_cells("B3:J3"); ov["B3"] = L["ov_sub"]; ov["B3"].font = F(italic=True, size=9, color="606060")
    ov.merge_cells("B4:J4"); ov["B4"] = L["ov_info"].replace("{ver}", ver); ov["B4"].font = F(size=10, color="404040")

    dsheets = [d for d, _, _ in DOMAINS]
    q = lambda d: f"'{d}'"
    sumk = lambda cell: "+".join(f"{q(d)}!${cell[0]}${cell[1:]}" for d in dsheets)
    hdr = 11; first = hdr + 1; last = hdr + len(DOMAINS); tot = last + 1
    for rr in range(6, 10):
        for cc in (2, 3): ov.cell(rr, cc).fill = fill(NAVY)
    ov.merge_cells("B6:C6"); ov["B6"] = L["ov_score"]; ov["B6"].alignment = Alignment("center", "center")
    ov["B6"].font = F(bold=True, size=12, color="FFFFFF")
    ov.merge_cells("B7:C9")
    ov["B7"] = f'=IF(({sumk("K2")})=0,"-",ROUND(({sumk("K1")})/({sumk("K2")}),1))'
    ov["B7"].font = F(bold=True, size=40, color="FFFFFF"); ov["B7"].alignment = Alignment("center", "center")
    ov.merge_cells("D6:E6"); ov["D6"] = L["ov_grade"]; ov["D6"].font = F(bold=True, size=12)
    ov["D6"].alignment = Alignment("center", "center"); ov["D6"].fill = fill(GOLD)
    ov.merge_cells("D7:E9")
    miss = f"$G${tot}"
    # 미입력이 있으면 '미완료', 적용 KPI가 하나도 없으면 '평가 대상 없음'
    ov["D7"] = (f'=IF({miss}>0,"{L["g_incomplete"]}",IF(NOT(ISNUMBER($B$7)),"{L["g_noapp"]}",'
                f'IF($B$7>={SET}!$B$11,"Utama",IF($B$7>={SET}!$B$12,"Madya",'
                f'IF($B$7>={SET}!$B$13,"Pratama","{L["g_below"]}")))))')
    ov["D7"].font = F(bold=True, size=28, color=GOLD); ov["D7"].alignment = Alignment("center", "center"); ov["D7"].fill = fill("FFF8E1")
    # BGC 등급 (GOV-05) — 성과 등급과 병기 (보고서 6.3.2)
    ov.merge_cells("F6:G6"); ov["F6"] = L["ov_bgc"]; ov["F6"].font = F(bold=True, size=11, color="FFFFFF")
    ov["F6"].alignment = Alignment("center", "center"); ov["F6"].fill = fill(BLUE)
    ov.merge_cells("F7:G9")
    b = bgc_ref
    ov["F7"] = (f'=IF(NOT(ISNUMBER({b})),"{L["bgc_none"]}",IF({b}>={SET}!$B$11,"Utama",IF({b}>={SET}!$B$12,"Madya",'
                f'IF({b}>={SET}!$B$13,"Pratama","{L["bgc_below"]}")))&CHAR(10)&TEXT({b},"0.0")&"%")')
    ov["F7"].font = F(bold=True, size=18, color=BLUE); ov["F7"].alignment = Alignment("center", "center", wrap_text=True)
    ov["F7"].fill = fill(VLBLUE)
    ov.merge_cells("H6:J6"); ov["H6"] = L["ov_meaning"]; ov["H6"].font = F(bold=True, size=11); ov["H6"].fill = fill(LBLUE)
    ov.merge_cells("H7:J9")
    meaning = (f'IF({miss}>0,{L["m_inc"].replace("{n}", miss)},IF(NOT(ISNUMBER($B$7)),"{L["m_none"]}",'
               f'IF($B$7>={SET}!$B$11,"{L["m_u"]}",IF($B$7>={SET}!$B$12,"{L["m_m"]}",'
               f'IF($B$7>={SET}!$B$13,"{L["m_p"]}","{L["m_b"]}")))))')
    ov["H7"] = (f'="{L["bgc_lbl"]}"&IF(ISNUMBER({b}),LEFT($F$7,FIND(CHAR(10),$F$7)-1),"{L["bgc_none"]}")&"{L["perf_lbl"]}"&$D$7'
                f'&CHAR(10)&{meaning}')
    ov["H7"].font = F(size=10); ov["H7"].alignment = Alignment("left", "center", wrap_text=True)

    ov.merge_cells(f"B{hdr-1}:J{hdr-1}"); ov.cell(hdr - 1, 2, L["ov_table"]).font = F(bold=True, size=12, color=NAVY)
    for i, t in enumerate(L["ov_heads"]):
        c = ov.cell(hdr, 2 + i, t); c.font = F(bold=True, color="FFFFFF"); c.fill = fill(BLUE)
        c.alignment = Alignment("center", "center", wrap_text=True); c.border = border
    ov.row_dimensions[hdr].height = 30
    for i, (dname, _, color) in enumerate(DOMAINS):
        r = first + i; d = q(dname)
        vals = [dname, f"={d}!$B$2", f"={d}!$D$3", f"=COUNT({d}!$H$5:$H$600)", f"={d}!$K$4", f"={d}!$K$3",
                f"=SUM({d}!$J$5:$J$600)", f"=IFERROR(ROUND({d}!$K$2/({sumk('K2')})*100,1),0)", L["dom_desc"][dname]]
        for j, v in enumerate(vals):
            c = ov.cell(r, 2 + j, v); c.border = border; c.font = F()
            c.alignment = Alignment("center" if 0 < j < 8 else "left", "center")
        ov.cell(r, 2).font = F(bold=True, color=color); ov.cell(r, 10).font = F(size=9, color="707070")
    # 종합 행: 가중치 비중은 반올림 합(99.9 등)이 아니라 100(적용 KPI가 없으면 0)으로 표시
    tv = ([L["ov_total"], "=$B$7", "=$D$7"] + [f"=SUM({col}{first}:{col}{last})" for col in "EFGH"]
          + [f'=IF(({sumk("K2")})=0,0,100)', L["ov_total_note"]])
    for j, v in enumerate(tv):
        c = ov.cell(tot, 2 + j, v); c.fill = fill(LBLUE); c.border = border
        c.font = F(bold=True, color=NAVY); c.alignment = Alignment("center" if j else "left", "center")

    data_ref = Reference(ov, min_col=3, min_row=hdr, max_row=last)
    cats = Reference(ov, min_col=2, min_row=first, max_row=last)
    radar = RadarChart(); radar.type = "filled"; radar.style = 26; radar.title = L["radar"]
    radar.add_data(data_ref, titles_from_data=True); radar.set_categories(cats); radar.height = 8.5; radar.width = 11
    radar.x_axis.delete = False; radar.y_axis.delete = True; radar.legend = None
    ov.add_chart(radar, f"B{tot+2}")
    bar = BarChart(); bar.type = "bar"; bar.style = 10; bar.title = L["bar"]
    bar.add_data(data_ref, titles_from_data=True); bar.set_categories(cats)
    bar.y_axis.scaling.min = 0; bar.y_axis.scaling.max = 100; bar.legend = None; bar.height = 8.5; bar.width = 13
    bar.x_axis.delete = False; bar.y_axis.delete = False
    ov.add_chart(bar, f"F{tot+2}")

    gr = tot + 20
    ov.merge_cells(f"B{gr}:J{gr}"); ov.cell(gr, 2, L["guide_title"]).font = F(bold=True, size=12, color=NAVY)
    for g in L["guide"]:
        gr += 1
        ov.merge_cells(f"B{gr}:J{gr}")
        c = ov.cell(gr, 2, g); c.font = F(size=10); c.alignment = Alignment("left", "center", wrap_text=True)
        ov.row_dimensions[gr].height = 28
    gr += 2
    ov.merge_cells(f"B{gr}:J{gr}"); ov.cell(gr, 2, L["ov_map"]).font = F(bold=True, size=10, color=GREEN)
    ov.sheet_view.showGridLines = False; ov.freeze_panes = "A5"

    order = [L["overview"], SET] + dsheets
    wb._sheets.sort(key=lambda s: order.index(s.title))
    wb.active = 0

    # 보호 + 기본 글꼴 통일
    for ws in wb.worksheets:
        ws.protection.sheet = True
        ws.protection.formatColumns = False
        ws.protection.formatRows = False
        for rowc in ws.iter_rows():
            for cell in rowc:
                if cell.value is not None and not isinstance(cell, MergedCell) and cell.font.name != FN:
                    cell.font = cell.font.copy(name=FN)
    wb.save(out_path)
    return out_path


def recalc_with_excel(paths):
    """Excel 로 열어 전체 재계산 후 저장한다(계산값이 파일에 저장되어 미리보기·다른 프로그램에서도 값이 보인다).
    Excel 이 없으면 건너뛴다. 반환: 재계산한 파일 수"""
    try:
        import win32com.client
    except ImportError:
        print("  (pywin32 없음 — Excel 재계산 생략. 파일을 Excel 에서 열면 자동 계산됩니다)")
        return 0
    try:
        xl = win32com.client.DispatchEx("Excel.Application")
    except Exception as e:  # Excel 미설치
        print("  (Excel 실행 불가 — 재계산 생략:", e, ")")
        return 0
    xl.Visible = False; xl.DisplayAlerts = False
    n = 0
    try:
        for p in paths:
            wbk = xl.Workbooks.Open(os.path.abspath(p))
            xl.CalculateFull()
            wbk.Save(); wbk.Close(False)
            n += 1
    finally:
        xl.Quit()
    for p in paths:
        _reset_last_author(p)
    return n


def _reset_last_author(path):
    """Excel 저장 때 찍히는 '마지막으로 수정한 사람'(이 PC 의 Office 사용자 이름)을 작성자 값으로 되돌린다."""
    import shutil
    import zipfile
    tmp = path + ".tmp"
    with zipfile.ZipFile(path) as zin, zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED) as zout:
        for item in zin.infolist():
            buf = zin.read(item.filename)
            if item.filename == "docProps/core.xml":
                xml = buf.decode("utf-8")
                m = re.search(r"<dc:creator>(.*?)</dc:creator>", xml)
                creator = m.group(1) if m else ""
                xml = re.sub(r"<cp:lastModifiedBy>.*?</cp:lastModifiedBy>",
                             f"<cp:lastModifiedBy>{creator}</cp:lastModifiedBy>", xml)
                buf = xml.encode("utf-8")
            zout.writestr(item, buf)
    shutil.move(tmp, path)


def build_all(data, out_dir, files, recalc=True):
    """데모·빈 양식을 만들고(선택) Excel 로 재계산한다. files: {'demo': 파일명, 'template': 파일명}"""
    paths = []
    for mode, name in files.items():
        p = build(data, mode, os.path.join(out_dir, name))
        print("saved:", p)
        paths.append(p)
    if recalc:
        n = recalc_with_excel(paths)
        if n:
            print(f"recalculated with Excel: {n} file(s)")
    return paths
