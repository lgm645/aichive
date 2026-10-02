# 배포 가이드 — 무료 티어 공개 운영 (동시 사용자 < 1000)

> 기존 프로젝트에서 유래한 배포 참고 문서다. AICHIVE는 notice_all 운영 인프라와 분리된 개발/운영 환경을 사용한다.
> 하네스 작업에서는 배포·DB 초기화·수집을 실행하지 않는다. 현재 접속·배포 상태는 [PROJECT_STATE](docs/PROJECT_STATE.md), 안전한 검증은 [개발 절차](docs/development/WORKFLOW.md)를 따른다.
> 아래 용량·비용 설명은 과거 가정이며 현재 서비스 한도나 1,000명 동접을 검증한 결과가 아니다.

구성: **Supabase(DB) + Vercel(웹) + GitHub Actions(수집)**.
코드는 그대로, **환경변수만** 바꾸면 로컬(PGlite) → 운영(Postgres)으로 전환된다.

## 왜 <1000 동접에도 무료로 버티나
- 피드 조회는 기본 **60초 캐시**(`unstable_cache`)를 사용한다. 수집 워크플로는 매시간으로 설정되어 있고 수동 새로고침 API도 DB에 쓴다.
  캐시가 실제 동접 처리량이나 DB 부하를 보증하지는 않는다.
- DB 연결은 **Supabase 트랜잭션 풀러(PgBouncer)** 를 쓴다(코드에 `prepare:false` 반영됨) →
  서버리스 함수가 많아도 연결 고갈 없음.
- 데이터는 공지 텍스트라 수만 건이어도 수 MB → Supabase Free(500MB) 여유.

---

## 1) Supabase — DB

1. <https://supabase.com> → 프로젝트 생성(리전: `Northeast Asia (Seoul)` 권장).
2. **Connect**(상단) 또는 **Project Settings → Database**에서 두 가지 연결 문자열을 확인:
   - **Transaction pooler** (포트 **6543**) — 웹앱(Vercel)용. 형태:
     `postgresql://postgres.[ref]:[PW]@aws-0-[region].pooler.supabase.com:6543/postgres`
   - **Direct** (포트 5432) 또는 Session pooler — 수집기(GitHub Actions)용.
3. 스키마 적용 — 로컬에서 한 번(아무 연결 문자열이나 가능):
   ```bash
   # PowerShell
   $env:DB_DRIVER="postgres"; $env:DATABASE_URL="<연결 문자열>"; npm run db:init
   ```
   또는 Supabase **SQL Editor**에 `db/schema.sql` 내용을 붙여넣고 실행.

## 2) GitHub — 코드 올리기

```bash
# AICHIVE는 이미 원격이 연결된 저장소다. 작업 브랜치와 origin을 확인한다.
git remote -v
git branch --show-current
# 작업 브랜치 checkpoint/PR 절차는 docs/development/WORKFLOW.md 참고.
```

## 3) Vercel — 웹앱

1. <https://vercel.com> → **Add New… → Project** → 위 GitHub 저장소 import (Next.js 자동 인식).
2. **Environment Variables**:
   | Key | Value |
   |---|---|
   | `DB_DRIVER` | `postgres` |
   | `DATABASE_URL` | **Transaction pooler URL (6543)** |
   | `PG_POOL_MAX` | `3` (선택, 기본 3) |
   | `FEED_REVALIDATE` | `60` (선택, 피드 캐시 초) |
3. 승인된 AICHIVE 환경에 **Deploy** → `https://<프로젝트>.vercel.app` 공개. (피드 조회는 저장된 DB를 사용하며 수동 새로고침은 쓰기도 수행)

## 4) GitHub Actions — 주기 수집 (1시간마다)

`.github/workflows/scrape.yml` 가 이미 있다.
저장소 **Settings → Secrets and variables → Actions → New repository secret**:
| Secret | Value |
|---|---|
| `DATABASE_URL` | Direct(5432) 또는 Session pooler URL |
| `SCRAPER_CONTACT` | 연락 이메일 (선택, User-Agent에 포함) |

→ **Actions** 탭에서 `scrape` 워크플로를 **Run workflow**로 한 번 수동 실행해 적재 확인.
이후 매시간 수집하도록 설정되어 있다(정시 실행 보장 아님). DB upsert 후 조회 캐시는 기본 60초 재검증 정책을 따르며, 이미 열린 화면을 자동 갱신하지는 않는다.

## 5) 동작 확인
- `https://<프로젝트>.vercel.app` 에 공지 노출, 필터/검색/“새 글”/페이지네이션 동작.
- `https://<프로젝트>.vercel.app/feed.xml` RSS 정상.

---

## 비용 / 한도 (동접 < 1000 기준)

| 구성요소 | 티어 | 비고 |
|---|---|---|
| Vercel | Hobby(무료) | 개인·비상업 프로젝트. 60초 캐시로 함수 호출 적음 |
| Supabase | Free | 과거 500MB·풀러 가정. 실제 플랜·휴면 정책은 배포 전 확인 |
| GitHub Actions | Free | 현재 매시간 설정. 실제 실행 시간·사용량·한도는 배포 전 확인 |

**확장 시**: 동접이 더 커지거나 비상업 제한이 걸리면 Vercel Pro / Supabase Pro로 올리면 된다.
수집 주기는 `scrape.yml`의 `cron`으로 조절(예: 3시간 `0 */3 * * *`).

## 환경변수 정리
| 변수 | 로컬 | 운영 |
|---|---|---|
| `DB_DRIVER` | `pglite` | `postgres` |
| `DATABASE_URL` | (불필요) | Supabase 연결 문자열 |
| `PGLITE_DATA` | `./.pgdata` | (불필요) |
| `PG_POOL_MAX` | — | `3` |
| `FEED_REVALIDATE` | `60` | `60` |
| `SCRAPER_CONTACT` | (선택) | (선택) |
