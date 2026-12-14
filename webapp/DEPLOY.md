# 배포 방법

배포 전에 `npm test`(엔진과 Excel 결과 비교, DB, API)가 통과하는지 확인한다. v1 웹앱이 만든 SQLite 파일은 첫 실행 때 필요한 열(BGC 등급, 이행 단계, 도구 버전)이 자동으로 추가된다.

배포 조건:
- Node.js 22.13 이상 (내장 `node:sqlite` 사용)
- 런타임 의존성은 express 하나, 빌드 단계 없음
- SQLite 단일 파일 DB를 쓰므로 쓰기 가능한 디스크가 필요하다. 데이터를 유지하려면 영구 디스크(볼륨)가 있어야 한다.
- 서버는 `PORT`, `DB_PATH` 환경변수를 읽고 `0.0.0.0`에서 동작한다.

Vercel, Netlify, Cloudflare Workers 같은 서버리스 환경은 로컬 파일 SQLite와 상시 Express 프로세스를 쓸 수 없어 맞지 않는다.

## 플랫폼 비교 (2026년 기준)

| 플랫폼 | 비용 | SQLite 영구 저장 | 유휴 시 동작 | 비고 |
|---|---|---|---|---|
| Render Free | 무료, 카드 불필요 | 불가 (재시작 때 초기화) | 15분 후 정지, 첫 접속 30~60초 | 가장 간단 |
| Koyeb Free | 무료 | 불가 | 1시간 후 정지 | 무료 대안 |
| Fly.io | 월 2달러 내외 | 볼륨 사용 가능 | scale-to-zero 선택 | CLI로 자동 배포 (아래 스크립트) |
| Railway | 체험 후 월 5달러 | 볼륨 사용 가능 | 상시 동작 | |
| Oracle Always Free VM | 무료 | 가능 (VM 디스크) | 상시 동작 | 초기 설정이 많음 |

- 카드 없이 빨리 띄워 보려면 Render Free. 데이터는 재배포, 재시작 때 지워진다.
- 데이터를 유지하면서 자동 배포하려면 Fly.io.
- 장기간 무료로 상시 운영하려면 Oracle Always Free VM.

---

## 방법 A: Fly.io 자동 배포

PowerShell(Windows)에서 실행한다. Docker와 flyctl이 없어도 된다. 스크립트가 flyctl을 설치하고 빌드는 Fly 원격 빌더가 한다. Fly 계정(카드 등록 필요)만 있으면 된다.

```powershell
cd webapp
./deploy_fly.ps1                                   # 기본 이름, 싱가포르 리전
./deploy_fly.ps1 -AppName my-kpi-demo -Region nrt  # 이름, 리전 지정 (nrt: 도쿄)
```

스크립트가 하는 일: flyctl 설치, 로그인(브라우저), 앱 생성, SQLite용 볼륨 생성, 단일 머신 배포, `GET /api/catalog` 확인(도구 버전, KPI 수). 끝나면 `https://<AppName>.fly.dev` 주소를 출력한다.

관련 파일: `Dockerfile`(Node 22), `fly.toml`(볼륨 `/data`, PORT/DB_PATH, scale-to-zero), `.dockerignore`.

- 로그: `flyctl logs -a <AppName>`
- 재배포: 코드 수정 후 `./deploy_fly.ps1` 다시 실행
- 삭제(과금 중지): `flyctl apps destroy <AppName>`
- CI 배포: `fly tokens create deploy`로 토큰을 받아 `FLY_API_TOKEN` 환경변수에 넣으면 로그인 단계를 건너뛴다.

로컬 Docker 확인:
```powershell
docker build -t kpi-webapp .
docker run --rm -p 8080:8080 kpi-webapp
# http://localhost:8080
```

---

## 방법 B: Render 무료 배포

1. 이 저장소를 GitHub에 올린다. 저장소 루트의 `render.yaml`이 `webapp` 폴더를 서비스 루트로 지정한다.
2. https://dashboard.render.com 에서 New, Blueprint를 고르고 저장소를 선택한다.
   - 직접 만들 때는 New, Web Service에서 Root Directory `webapp`, Build `npm install`, Start `npm start`, 환경변수 `NODE_VERSION=22.14.0`.
3. 배포가 끝나면 `https://<서비스명>.onrender.com`에 접속한다.

무료 플랜은 영구 디스크가 없어 SQLite 데이터가 재배포, 재시작 때 초기화된다. 데이터를 유지하려면 유료 플랜에서 Disk를 `/data`에 붙이고 `DB_PATH=/data/assessments.db`로 설정한다.

---

## 방법 C: Oracle Always Free VM

1. OCI에서 Ampere A1(Always Free) 인스턴스와 Ubuntu를 만들고 80/443 포트를 연다.
2. VM에 Node 22를 설치하고(nodesource 또는 nvm) 코드를 복사한 뒤 `npm install`, `pm2`나 `systemd`로 `npm start`를 상시 실행한다. 앞단에 nginx(TLS)를 둔다.
   SQLite 파일은 VM 디스크에 그대로 남는다.

## 참고
- Fly.io 요금: https://fly.io/docs/about/pricing/
- Render 무료 플랜: https://render.com/docs/free
- Railway 요금: https://docs.railway.com/pricing/plans
- Koyeb 요금: https://www.koyeb.com/docs/faqs/pricing
- Oracle Always Free: https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm
