# ikn_smart_building_tool

인도네시아 스마트빌딩 KPI 평가도구(6개 도메인, 65개 KPI) 웹앱이다.
Excel 평가도구(v4)와 같은 계산을 웹 화면에서 한다. 실측값을 넣으면 KPI별 달성점수, 도메인 점수, 성과 점수와 등급, BGC 등급이 바로 계산된다. 한국어, 영문 화면을 모두 지원한다.

'대시보드' 탭에는 보고서에 설계한 대시보드 화면이 실제 입력값으로 그려진다.
종합, 도메인, KPI 순서로 누르면 들어간다. KPI 화면은 측정 유형에 따라 템플릿 T1~T4로 그린다.
주소 끝에 `#dashboard/ENE-01`처럼 붙여 바로 열 수도 있다.

자세한 설명(계산 규칙, REST API, 데이터 형식)은 [webapp/README.md](webapp/README.md), 배포는 [webapp/DEPLOY.md](webapp/DEPLOY.md)를 본다.

## 실행

### 방법 1: 서버로 쓰기 (평가 저장, 불러오기를 SQLite에)

필요한 것: Node.js 22.13 이상

```bash
cd webapp
npm install
npm start
```

브라우저에서 http://localhost:3000 을 연다. 저장 파일은 `webapp/data` 폴더에 생긴다.
포트와 DB 위치는 환경변수로 바꾼다: `PORT=8080 DB_PATH=/var/data/kpi.db npm start`

### 방법 2: Node.js 없이 쓰기 (계산만, 저장은 브라우저에)

필요한 것: Python 3

```bash
cd webapp
python -m http.server 3000 --bind 127.0.0.1 --directory public
```

브라우저에서 http://localhost:3000 을 연다. 저장한 평가는 그 브라우저에만 남는다. 파일로 남기려면 화면의 JSON 내보내기를 쓴다.

### 방법 3: Docker

```bash
cd webapp
docker build -t kpi-webapp .
docker run --rm -p 8080:8080 -v kpi_data:/data kpi-webapp
```

## 검증

- 브라우저에서 http://localhost:3000/selftest.html
  Excel이 계산한 결과와 웹앱의 계산을 비교한다(시나리오 66개, 한/영). 대시보드 측정지표 113개가 보고서 대시보드 그림의 값과 같은지, 모든 화면이 오류 없이 그려지는지도 확인한다.
- `cd webapp && npm test`
  위 비교에 더해 저장(SQLite)과 서버 API까지 확인한다.

## 배포

- Fly.io: `webapp/deploy_fly.ps1` (또는 `deploy_fly.bat`) 실행. SQLite용 볼륨까지 만든다.
- Render: 저장소 루트의 `render.yaml`로 Blueprint 배포(무료 플랜은 재시작 때 데이터 초기화).

## 폴더 구성

```
build_kpi_excel.py       Excel 평가도구 생성기 (한국어 KPI 정의)
build_kpi_excel_en.py    Excel 평가도구 생성기 (영문 KPI 정의)
kpi_excel_core.py        두 생성기가 함께 쓰는 생성 코드
render.yaml              Render 배포 설정
webapp/
  server.js, db.js       서버와 저장 (Express, node:sqlite)
  test.js                테스트
  public/                화면과 계산 엔진 (index.html, js/engine.js 등)
  gen_catalog.py         KPI 정의를 Excel 생성기에서 읽어 public/js/catalog.js를 만든다
  dashboard_measures.py  KPI별 대시보드 측정지표 구성
  gen_dashboards.py      측정지표를 입력 칸에 연결해 public/js/dashspec.js를 만든다
  Dockerfile, fly.toml, deploy_fly.ps1, deploy_fly.bat
```

## KPI 정의를 바꾸려면

`build_kpi_excel.py`, `build_kpi_excel_en.py`를 고친 뒤 `webapp` 폴더에서 `python gen_catalog.py`를 실행한다(openpyxl 필요).
입력 항목이 바뀌었으면 `dashboard_measures.py`도 고치고 `python gen_dashboards.py`를 실행한다. 그다음 `npm test`로 확인한다.

## License

MIT
