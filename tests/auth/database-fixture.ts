import { PGlite } from "@electric-sql/pglite";
import { readFile, readdir } from "node:fs/promises";

export const userA = "11111111-1111-4111-8111-111111111111";
export const userB = "22222222-2222-4222-8222-222222222222";
export const unconfirmed = "33333333-3333-4333-8333-333333333333";

// This is a memory PostgreSQL model with a synthetic auth schema, NOT Supabase integration.
export async function databaseFixture({ applyMigrations = true } = {}) {
  const db = new PGlite();
  await db.waitReady;
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create schema auth;
    create table auth.users(id uuid primary key, email_confirmed_at timestamptz);
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
    $$;
    grant usage on schema auth to anon, authenticated, service_role;
  `);
  await db.query("insert into auth.users values ($1, now()), ($2, now()), ($3, null)", [userA, userB, unconfirmed]);
  await db.exec(await readFile("tests/auth/storage-fixture.sql", "utf8"));
  await db.exec(await readFile("db/schema.sql", "utf8"));
  const migrations = await Promise.all((await readdir("supabase/migrations")).filter(f => f.endsWith(".sql")).sort().map(async name => ({ name, sql: await readFile(`supabase/migrations/${name}`, "utf8") })));
  if (applyMigrations) for (const entry of migrations) await db.exec(entry.sql);
  const migration = migrations[0].sql;
  async function asUser<T>(id: string | null, action: (tx: Parameters<Parameters<typeof db.transaction>[0]>[0]) => Promise<T>): Promise<T> {
    return db.transaction(async (tx) => {
      await tx.exec(id ? "set local role authenticated" : "set local role anon");
      await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [id ?? ""]);
      return action(tx);
    });
  }
  return { db, asUser, migration, migrations };
}
