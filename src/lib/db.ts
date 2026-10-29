import type { NoticeItem } from "./types";
import { makeNoticeId } from "./normalize";
import { databaseConfig } from "./db-config";
import { CollectionError } from "./collection-errors";
import { AsyncLocalStorage } from "node:async_hooks";

// ── DB 드라이버 추상화 ────────────────────────────────────────────
// 로컬:  PGlite (임베디드 Postgres, WASM) — 외부 서비스 불필요
// 배포:  postgres.js + 실제 Postgres/Supabase
// 둘 다 진짜 Postgres 라 동일 SQL 이 그대로 동작한다. DB_DRIVER 로 선택.
type Row = Record<string, any>;

export interface Driver {
  kind: "postgres" | "pglite";
  query(text: string, params?: unknown[]): Promise<Row[]>;
  exec(text: string): Promise<void>;
  end(): Promise<void>;
}

let _driver: Promise<Driver> | null = null;
const scopedDriver = new AsyncLocalStorage<Driver>();
export function withDatabaseDriver<T>(database: Driver, action: () => Promise<T>): Promise<T> {
  return scopedDriver.run(database, action);
}
export async function collectorDriver(url: string, local: boolean): Promise<Driver> {
  const { default: postgres } = await import("postgres");
  const sql = postgres(url, { prepare: false, max: 1, ssl: local ? undefined : "require",
    idle_timeout: 1, connect_timeout: 5, onnotice: () => {}, connection: { statement_timeout: 10000 } });
  return { kind: "postgres", query: (t,p=[]) => sql.unsafe(t,p as never[]) as unknown as Promise<Row[]>,
    exec: async t => { await sql.unsafe(t); }, end: () => sql.end({timeout:5}) };
}

function driver(): Promise<Driver> {
  const scoped = scopedDriver.getStore();
  if (scoped) return Promise.resolve(scoped);
  if (!_driver) _driver = init();
  return _driver;
}

async function init(): Promise<Driver> {
  const config = databaseConfig(process.env);
  if (config.kind === "postgres") {
    const { default: postgres } = await import("postgres");
    const sql = postgres(config.url, {
      // 서버리스(Vercel)에서 Supabase 트랜잭션 풀러(PgBouncer, 6543)를 쓰려면 필수:
      prepare: false,
      max: Number(process.env.PG_POOL_MAX ?? 3),
      ssl: config.local ? undefined : "require",
      idle_timeout: 20,
      connect_timeout: 10,
      onnotice: () => {},
    });
    return {
      kind: "postgres",
      query: (t, p = []) => sql.unsafe(t, p as never[]) as unknown as Promise<Row[]>,
      exec: async (t) => {
        await sql.unsafe(t);
      },
      end: () => sql.end(),
    };
  }

  // 기본: PGlite (파일 백업, 단일 프로세스)
  const { PGlite } = await import("@electric-sql/pglite");
  const pg = new PGlite(config.dataDir);
  await pg.waitReady;
  return {
    kind: "pglite",
    query: async (t, p = []) => (await pg.query(t, p)).rows as Row[],
    exec: async (t) => {
      await pg.exec(t);
    },
    end: () => pg.close(),
  };
}

export async function initSchema(schemaSql: string): Promise<void> {
  await (await driver()).exec(schemaSql);
}

export async function endDb(): Promise<void> {
  const pending = _driver;
  _driver = null;
  metaEnsured = false;
  if (!pending) return;
  // A failed initialization has no client to close. Do not rethrow it during cleanup.
  const d = await pending.catch(() => null);
  if (d) await d.end();
}

// Reuse the collector's single pool; never open a second writer connection.
export async function checkCollectionHealth(): Promise<void> {
  try {
    const d = await driver();
    await d.query("select source_id,attempt_token,last_attempt_at,last_finished_at,last_success_at,status,failure_code from notice_private.collection_health limit 0");
    const [r] = await d.query(`select
      has_function_privilege(current_user,'notice_private.begin_collection_attempt(text)','EXECUTE') and
      has_function_privilege(current_user,'notice_private.finish_collection_attempt(text,uuid,text)','EXECUTE') and
      has_table_privilege(current_user,'notice_private.collection_health','INSERT') and
      has_table_privilege(current_user,'notice_private.collection_health','UPDATE') as allowed`);
    if (!r?.allowed) throw new Error();
  } catch { throw new CollectionError("COLLECTION_HEALTH_FAILED"); }
}
export async function beginCollectionAttempt(source: string): Promise<string | null> {
  try {
    const [r] = await (await driver()).query("select notice_private.begin_collection_attempt($1)::text as token", [source]);
    if (!r || (r.token !== null && typeof r.token !== "string")) throw new Error();
    return r.token === null ? null : String(r.token);
  } catch { throw new CollectionError("COLLECTION_HEALTH_FAILED"); }
}
export async function finishCollectionAttempt(source: string, token: string, error: string | null): Promise<void> {
  try {
    await (await driver()).query("select notice_private.finish_collection_attempt($1,$2::uuid,$3)", [source,token,error]);
  } catch { throw new CollectionError("COLLECTION_HEALTH_FAILED"); }
}
export async function reserveCollectionRequest(source: string, token: string): Promise<number> {
  const [r] = await (await driver()).query("select notice_private.reserve_collection_request($1,$2::uuid) as slot", [source,token]);
  const at = new Date(r?.slot).getTime();
  if (!Number.isFinite(at)) throw new CollectionError("COLLECTION_HEALTH_FAILED");
  return at;
}
export async function postponeCollectionHost(source: string, token: string, seconds: number): Promise<void> {
  await (await driver()).query("select notice_private.postpone_collection_host($1,$2::uuid,$3::double precision)", [source,token,seconds]);
}
export async function collectionRequestNotBefore(source: string, token: string): Promise<number> {
  const [row] = await (await driver()).query("select notice_private.collection_request_not_before($1,$2::uuid) as slot", [source,token]);
  if (row?.slot === null) return 0;
  const at = new Date(row?.slot).getTime();
  if (!Number.isFinite(at)) throw new CollectionError("COLLECTION_HEALTH_FAILED");
  return at;
}

// Public source metadata never supplies a fetch URL. A normalized installation
// may collect only active, repository-registered sources. Only PGlite retains
// the local legacy bootstrap; PostgreSQL cannot fall back on a missing registry.
export async function activeCollectorIds(requireRegistry = false): Promise<Set<string> | null> {
  const d = await driver();
  try {
    const [exists] = await d.query("select to_regclass('public.notice_sources') is not null as sources, to_regclass('notice_private.collectors') is not null as collectors");
    if (!exists.sources && !exists.collectors && d.kind === "pglite" && !requireRegistry) return null;
    if (!exists.sources || !exists.collectors) throw new CollectionError("DB_REGISTRY_NOT_READY");
    const rows = await d.query("select s.source_id from public.notice_sources s join notice_private.collectors c using(source_id) where s.state='active'");
    return new Set(rows.map(row => String(row.source_id)));
  } catch { throw new CollectionError("DB_REGISTRY_NOT_READY"); }
}

// SELECT-only preflight. No DDL, registration, migration or metadata repair.
// It proves the collection read contract, not write privileges or live source health.
export async function checkCollectionReadiness(requireRegistry = false): Promise<void> {
  const d = await driver();
  try { await d.query("select 1"); }
  catch { throw new CollectionError("DB_CONNECTION_FAILED"); }
  try {
    const columns = await d.query(`select column_name, data_type, column_default from information_schema.columns
      where table_schema='public' and table_name='notices'`);
    const expected: Record<string, string> = {
      id: "text", source_id: "text", source_name: "text", category: "text", title: "text", url: "text",
      author: "text", external_id: "text", published_at: "timestamp with time zone", published_date: "date",
      has_attachment: "boolean", is_fixed: "boolean", views: "integer",
      scraped_at: "timestamp with time zone", first_seen_at: "timestamp with time zone",
    };
    if (Object.entries(expected).some(([name, type]) => !columns.some(c => c.column_name === name && c.data_type === type))) {
      throw new CollectionError("DB_SCHEMA_NOT_READY");
    }
    if (["first_seen_at", "scraped_at"].some(name => !columns.find(c => c.column_name === name)?.column_default)) {
      throw new CollectionError("DB_SCHEMA_NOT_READY");
    }
    const [key] = await d.query(`select exists(select 1 from pg_index i join pg_attribute a
      on a.attrelid=i.indrelid and a.attnum=i.indkey[0]
      where i.indrelid='public.notices'::regclass and i.indisunique and i.indisvalid
        and i.indimmediate and i.indnkeyatts=1 and i.indpred is null and a.attname='id') as present`);
    if (!key.present) throw new CollectionError("DB_SCHEMA_NOT_READY");
    await d.query(`select ${COLS.join(",")}, first_seen_at, scraped_at from public.notices limit 0`);
  } catch { throw new CollectionError("DB_SCHEMA_NOT_READY"); }
  await requireMeta(d);
  await activeCollectorIds(requireRegistry);
}

// ── 쓰기: 멱등 upsert ─────────────────────────────────────────────
const COLS = [
  "id", "source_id", "source_name", "category", "title", "url", "author",
  "published_at", "published_date", "has_attachment", "is_fixed", "views", "external_id",
] as const;

export async function upsertNotices(items: NoticeItem[], fence?: { source: string; token: string }) {
  if (items.length === 0) return { total: 0, inserted: 0, updated: 0 };
  const d = await driver();

  // 한 번의 수집 안에서 같은 글이 두 번(상단 고정 + 일반 목록) 잡히면 id 가 겹친다.
  // 한 INSERT 문이 동일 conflict 행을 두 번 건드리면 에러나므로 배치 내 중복 제거.
  const byId = new Map<string, NoticeItem>();
  for (const n of items) byId.set(makeNoticeId(n.sourceId, n.externalId), n);
  const deduped = [...byId.values()];
  if (fence && deduped.some(n=>n.sourceId!==fence.source)) throw new CollectionError("NOTICE_WRITE_FAILED");

  const params: unknown[] = [];
  const tuples = deduped
    .map((n) => {
      const row: Record<string, unknown> = {
        id: makeNoticeId(n.sourceId, n.externalId),
        source_id: n.sourceId,
        source_name: n.sourceName,
        category: n.category,
        title: n.title,
        url: n.url,
        author: n.author ?? null,
        published_at: n.publishedAt ?? null,
        published_date: n.publishedDate ?? null,
        has_attachment: n.hasAttachment ?? false,
        is_fixed: n.isFixed ?? false,
        views: n.views ?? null,
        external_id: n.externalId,
      };
      const base = params.length;
      params.push(...COLS.map((c) => row[c]));
      const types: Record<string,string> = {published_at:"timestamptz",published_date:"date",has_attachment:"boolean",is_fixed:"boolean",views:"integer"};
      return `(${COLS.map((name, j) => `$${base + j + 1}${fence ? `::${types[name]??"text"}` : ""}`).join(",")})`;
    })
    .join(",");

  // xmax = 0 → 이번에 새로 insert 된 행 (갱신과 구분).
  const lease = fence ? `with lease as materialized (
    select source_id from notice_private.collection_health
    where source_id=$${params.length+1} and attempt_token=$${params.length+2}::uuid
      and status='running' and lease_until>clock_timestamp() for update
  ), incoming (${COLS.join(",")}) as (values ${tuples})` : "";
  const values = fence ? "select incoming.* from incoming cross join lease where true" : `values ${tuples}`;
  const text = `${lease}
    insert into notices (${COLS.join(",")}) ${values}
    on conflict (id) do update set
      source_name    = excluded.source_name,
      category       = excluded.category,
      title          = excluded.title,
      url            = excluded.url,
      author         = excluded.author,
      published_at   = excluded.published_at,
      published_date = excluded.published_date,
      has_attachment = excluded.has_attachment,
      is_fixed       = excluded.is_fixed,
      views          = excluded.views,
      scraped_at     = now()
    returning (xmax = 0) as inserted`;

  const res = await d.query(text, fence ? [...params,fence.source,fence.token] : params);
  if (fence && res.length!==deduped.length) throw new CollectionError("COLLECTION_HEALTH_FAILED");
  const inserted = res.filter((r) => r.inserted).length;
  return { total: deduped.length, inserted, updated: deduped.length - inserted };
}

// 게시일은 우리가 글을 처음 발견한 날보다 미래일 수 없다.
// 과거 파서가 제목 속 행사 시작일을 게시일로 저장한 행처럼 이 불변식을 어긴
// 기존 데이터는, 매시간 수집한 first_seen_at의 KST 날짜로 안전하게 복구한다.
export async function repairFuturePublishedDates(): Promise<number> {
  const d = await driver();
  const rows = await d.query(
    `update notices
     set published_date = (first_seen_at at time zone 'Asia/Seoul')::date,
         published_at = date_trunc('day', first_seen_at at time zone 'Asia/Seoul') at time zone 'Asia/Seoul'
     where published_date > (first_seen_at at time zone 'Asia/Seoul')::date
     returning id`,
  );
  return rows.length;
}

// ── 읽기: 통합 피드 + 필터 + 검색 ────────────────────────────────
export interface NoticeFilter {
  source?: string;
  category?: string;
  q?: string;
  limit?: number;
  offset?: number;
}

export async function getNotices(f: NoticeFilter = {}): Promise<Row[]> {
  const d = await driver();
  const limit = Math.min(f.limit ?? 50, 200);
  const offset = Math.max(f.offset ?? 0, 0);
  const source = f.source ?? null;
  const category = f.category ?? null;
  const q = f.q ? `%${f.q}%` : null;

  return d.query(
    `select
       id, source_id, source_name, category, title, url, author,
       to_char((coalesce(published_at, first_seen_at) at time zone 'Asia/Seoul'), 'YYYY-MM-DD') as display_date,
       has_attachment, is_fixed, views,
       (extract(epoch from first_seen_at) * 1000)::float8 as first_seen_ms,
       (extract(epoch from coalesce(published_at, first_seen_at)) * 1000)::float8 as pub_ms
     from notices
     where ($1::text is null or source_id = $1)
       and ($2::text is null or category = $2)
       and ($3::text is null or title ilike $3)
     order by coalesce(published_at, first_seen_at) desc, id desc
     limit $4 offset $5`,
    [source, category, q, limit, offset],
  );
}

export async function countNotices(f: NoticeFilter = {}): Promise<number> {
  const d = await driver();
  const source = f.source ?? null;
  const category = f.category ?? null;
  const q = f.q ? `%${f.q}%` : null;
  const rows = await d.query(
    `select count(*)::int as n from notices
     where ($1::text is null or source_id = $1)
       and ($2::text is null or category = $2)
       and ($3::text is null or title ilike $3)`,
    [source, category, q],
  );
  return Number(rows[0]?.n ?? 0);
}

// ── 앱 메타 / 수동 새로고침 쿨다운 ───────────────────────────────
let metaEnsured = false;
async function requireMeta(d: Driver): Promise<void> {
  try {
    const columns = await d.query(`select column_name, data_type from information_schema.columns
      where table_schema='public' and table_name='app_meta'`);
    if (!columns.some(c => c.column_name === "key" && c.data_type === "text") ||
        !columns.some(c => c.column_name === "value" && c.data_type === "timestamp with time zone")) {
      throw new CollectionError("DB_METADATA_NOT_READY");
    }
    const rows = await d.query("select value from public.app_meta where key='last_refresh' and isfinite(value)");
    if (rows.length !== 1 || rows[0].value == null) throw new CollectionError("DB_METADATA_NOT_READY");
  } catch { throw new CollectionError("DB_METADATA_NOT_READY"); }
}

async function ensureMeta(d: Driver): Promise<void> {
  if (d.kind === "postgres") return requireMeta(d);
  if (metaEnsured) return;
  await d.exec(
    `create table if not exists app_meta (key text primary key, value timestamptz not null default now());
     insert into app_meta (key, value) values ('last_refresh', 'epoch') on conflict (key) do nothing;`,
  );
  metaEnsured = true;
}

export async function getLastRefreshMs(): Promise<number | null> {
  const d = await driver();
  await ensureMeta(d);
  const rows = await d.query(
    `select (extract(epoch from value) * 1000)::float8 as ms from app_meta where key = 'last_refresh'`,
  );
  const ms = rows[0]?.ms;
  return ms == null ? null : Number(ms);
}

export async function touchLastRefresh(): Promise<void> {
  const d = await driver();
  // Collection never initializes metadata. last_refresh is the shared cooldown
  // attempt marker, including failed attempts; it is not a success timestamp.
  const rows = await d.query(
    `update public.app_meta set value = now() where key='last_refresh' returning key`,
  );
  if (rows.length !== 1) throw new CollectionError("DB_METADATA_NOT_READY");
}

// 쿨다운이 지났을 때만 last_refresh 를 now() 로 원자적 갱신(동시 클릭/중복 수집 방지).
// 갱신에 성공하면 ok=true(이 호출이 새로고침 슬롯을 차지). 아니면 남은 초를 반환.
export async function claimRefresh(
  cooldownMin: number,
): Promise<{ ok: boolean; lastMs: number; remainingSec: number }> {
  const d = await driver();
  await ensureMeta(d);
  const claimed = await d.query(
    `update app_meta set value = now()
     where key = 'last_refresh' and value <= now() - ($1::int * interval '1 minute')
     returning (extract(epoch from value) * 1000)::float8 as ms`,
    [cooldownMin],
  );
  if (claimed.length) return { ok: true, lastMs: Number(claimed[0].ms), remainingSec: 0 };

  const cur = await d.query(
    `select (extract(epoch from value) * 1000)::float8 as ms,
            (extract(epoch from (value + ($1::int * interval '1 minute') - now())))::float8 as rem
     from app_meta where key = 'last_refresh'`,
    [cooldownMin],
  );
  const lastMs = cur[0] ? Number(cur[0].ms) : 0;
  const remainingSec = cur[0] ? Math.max(0, Math.ceil(Number(cur[0].rem))) : 0;
  return { ok: false, lastMs, remainingSec };
}

export async function getFacets(): Promise<{ sources: Row[]; categories: Row[] }> {
  const d = await driver();
  const [sources, categories] = await Promise.all([
    d.query(
      `select source_id, source_name, count(*)::int as count
       from notices group by 1, 2 order by source_name`,
    ),
    d.query(
      `select category, count(*)::int as count
       from notices group by 1 order by category`,
    ),
  ]);
  return { sources, categories };
}
