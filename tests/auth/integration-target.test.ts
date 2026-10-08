import assert from "node:assert/strict";
import test from "node:test";
import { localIntegrationTarget } from "./integration/target";

test("Opt-in integration runner refuses remote/production or unconfirmed target before connection", () => {
  const env = { AUTH_INTEGRATION_LOCAL: "1", NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321", APP_ORIGIN: "http://localhost:3000", AUTH_TEST_DATABASE_URL: "postgres://test:test@127.0.0.1:54322/postgres", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "synthetic-public", SUPABASE_SECRET_KEY: "synthetic-test-secret" };
  assert.throws(() => localIntegrationTarget({}));
  for (const [field, value] of [["NEXT_PUBLIC_SUPABASE_URL", "https://project.supabase.co"], ["AUTH_TEST_DATABASE_URL", "postgres://test:test@remote:54322/postgres"], ["AUTH_TEST_DATABASE_URL", "postgres://test:test@127.0.0.1:5432/notice_all"], ["APP_ORIGIN", "https://production.example"], ["AUTH_TEST_MAIL_URL", "http://remote:54324"], ["AUTH_INTEGRATION_LOCAL", "0"]]) assert.throws(() => localIntegrationTarget({ ...env, [field]: value }));
  assert.equal(localIntegrationTarget(env).url, "http://127.0.0.1:54321");
});
