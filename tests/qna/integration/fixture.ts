import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import postgres from "postgres";
import { createClient } from "@supabase/supabase-js";
import { requireAccount } from "../../../src/auth/account";
import { localStackEnvironment } from "../../auth/integration/local-stack";
import { localIntegrationTarget } from "../../auth/integration/target";

export { png, jpeg, invalidImages } from "../image-fixtures";
export async function qnaFixtures() {
  const env = localStackEnvironment(), target = localIntegrationTarget(env);
  const sql = postgres(target.database, { max: 6, connect_timeout: 5 });
  const sdk = () => createClient(target.url, target.key, { auth: { persistSession: false, autoRefreshToken: false } });
  const admin = createClient(target.url, target.secret, { auth: { persistSession: false, autoRefreshToken: false } });
  const tag = randomBytes(6).toString("hex"), password = randomBytes(24).toString("base64url");
  const users: { id: string; account_id: string; email: string; nickname: string; client: ReturnType<typeof sdk> }[] = [];
  const providerIds: string[] = [];
  const cleanup = async () => {
    const accounts = users.map(u => u.account_id);
    const upgraded = (await sql`select to_regclass('qna_private.evidence_object_map') is not null ready`)[0].ready;
    try {
      if (accounts.length) {
        const uploads = await sql`select upload_id from qna_private.evidence_uploads where author_account_id=any(${accounts}::uuid[])`;
        if (uploads.length) assert.equal((await admin.storage.from("qna-evidence").remove(uploads.map(u => u.upload_id))).error, null);
        if (upgraded && uploads.length) {
          const objects = await sql`select vault_path from qna_private.evidence_object_map where evidence_id=any(${uploads.map(u => u.upload_id)}::uuid[])`;
          if (objects.length) assert.equal((await admin.storage.from("qna-evidence-vault").remove(objects.map(o => o.vault_path))).error, null);
        }
        await sql.begin(async tx => {
          const foreign = await tx`select a.answer_id from qna_private.answers a join qna_private.questions q using(question_id)
            where q.author_account_id=any(${accounts}::uuid[]) and not a.author_account_id=any(${accounts}::uuid[])`;
          assert.equal(foreign.length, 0, "Preserve non-fixture contributions rather than deleting them");
          const foreignVotes = await tx`select e.event_id from qna_private.helpfulness_events e join qna_private.answers a using(answer_id)
            where a.author_account_id=any(${accounts}::uuid[]) and not e.actor_account_id=any(${accounts}::uuid[])`;
          assert.equal(foreignVotes.length, 0, "Preserve non-fixture votes rather than deleting them");
          const foreignCurrentness = await tx`select e.event_id from qna_private.currentness_events e join qna_private.answers a using(answer_id)
            where a.author_account_id=any(${accounts}::uuid[]) and not e.actor_account_id=any(${accounts}::uuid[])`;
          assert.equal(foreignCurrentness.length, 0, "Preserve non-fixture information evaluations rather than deleting them");
          if (upgraded) {
            const foreignReports = await tx`select case_id from qna_private.report_cases
              where (reporter_account_id=any(${accounts}::uuid[]) or target_account_id=any(${accounts}::uuid[]))
                and not (reporter_account_id=any(${accounts}::uuid[]) and target_account_id=any(${accounts}::uuid[]))`;
            assert.equal(foreignReports.length, 0, "Preserve non-fixture allegations and targets");
            const ownedCases = await tx`select case_id from qna_private.report_cases where reporter_account_id=any(${accounts}::uuid[])`;
            const ids = ownedCases.map(c => c.case_id);
            if (ids.length) {
              const foreignActors = await tx`select actor_account_id from qna_private.moderation_events where case_id=any(${ids}::uuid[]) and not actor_account_id=any(${accounts}::uuid[])`;
              assert.equal(foreignActors.length, 0, "Preserve non-fixture moderation activity");
              const foreignOwners = await tx`select r.request_id from qna_private.reconsideration_requests r join qna_private.moderation_actions a using(action_id)
                where a.case_id=any(${ids}::uuid[]) and not r.owner_account_id=any(${accounts}::uuid[])`;
              assert.equal(foreignOwners.length, 0, "Preserve non-fixture reconsideration requests");
              const guarded = [
                ["reconsideration_events", "qna_reconsideration_event_immutable"], ["reconsideration_requests", "qna_reconsideration_request_immutable"],
                ["moderation_actions", "qna_moderation_action_immutable"], ["moderation_hide_requests", "qna_hide_request_immutable"],
                ["moderation_events", "qna_moderation_event_immutable"], ["report_submissions", "qna_report_submission_immutable"],
              ];
              // Exclusive transactional locks; generated owners/cases only. The
              // public RPC surface has no trigger bypass or hard-delete action.
              for (const [table, trigger] of guarded) await tx.unsafe(`alter table qna_private.${table} disable trigger ${trigger}`);
              await tx`delete from qna_private.reconsideration_events where request_id in (select r.request_id from qna_private.reconsideration_requests r join qna_private.moderation_actions a using(action_id) where a.case_id=any(${ids}::uuid[]))`;
              await tx`delete from qna_private.reconsideration_state where request_id in (select r.request_id from qna_private.reconsideration_requests r join qna_private.moderation_actions a using(action_id) where a.case_id=any(${ids}::uuid[]))`;
              await tx`delete from qna_private.reconsideration_requests where action_id in (select action_id from qna_private.moderation_actions where case_id=any(${ids}::uuid[]))`;
              await tx`delete from qna_private.moderation_actions where case_id=any(${ids}::uuid[])`;
              await tx`delete from qna_private.moderation_hide_requests where case_id=any(${ids}::uuid[])`;
              await tx`delete from qna_private.moderation_events where case_id=any(${ids}::uuid[])`;
              await tx`delete from qna_private.report_submissions where case_id=any(${ids}::uuid[])`;
              await tx`delete from qna_private.report_cases where case_id=any(${ids}::uuid[])`;
              for (const [table, trigger] of guarded) await tx.unsafe(`alter table qna_private.${table} enable trigger ${trigger}`);
            }
            const unfinished = await tx`select p.permit_id from qna_private.evidence_serving_permits p
              join qna_private.answers a using(answer_id) where a.author_account_id=any(${accounts}::uuid[]) and p.finished_at is null`;
            assert.equal(unfinished.length, 0, "Prove owned worker/response stop before recovering an orphan permit");
            await tx`delete from qna_private.evidence_serving_permits where answer_id in (select answer_id from qna_private.answers where author_account_id=any(${accounts}::uuid[]))`;
            await tx`delete from qna_private.evidence_conversion_journal where evidence_id=any(${uploads.map(u => u.upload_id)}::uuid[])`;
            await tx`delete from qna_private.evidence_object_map where evidence_id=any(${uploads.map(u => u.upload_id)}::uuid[])`;
            // Permanent reservations are intentionally retained, even after
            // generated fixture content is removed: old tokens cannot revive.
            await tx`delete from qna_private.content_visibility where
              (kind='question' and target_id in (select question_id from qna_private.questions where author_account_id=any(${accounts}::uuid[])))
              or (kind='answer' and target_id in (select answer_id from qna_private.answers where author_account_id=any(${accounts}::uuid[])))`;
          }
          const evaluations = await tx`select event_id from qna_private.currentness_events where actor_account_id=any(${accounts}::uuid[])`;
          if (evaluations.length) {
            await tx`delete from qna_private.currentness_state where actor_account_id=any(${accounts}::uuid[])`;
            await tx.unsafe("alter table qna_private.currentness_events disable trigger qna_currentness_event_guard");
            await tx`delete from qna_private.currentness_events where event_id=any(${evaluations.map(e => e.event_id)}::uuid[])`;
            await tx.unsafe("alter table qna_private.currentness_events enable trigger qna_currentness_event_guard");
          }
          const votes = await tx`select e.event_id from qna_private.helpfulness_events e
            where e.actor_account_id=any(${accounts}::uuid[])`;
          if (votes.length) {
            // Owned generated actors only; same transactional trigger guard as
            // acceptance cleanup. Ordinary RPCs have no bypass capability.
            await tx`delete from qna_private.helpfulness_state where actor_account_id=any(${accounts}::uuid[])`;
            await tx.unsafe("alter table qna_private.helpfulness_events disable trigger qna_helpfulness_event_guard");
            await tx`delete from qna_private.helpfulness_events where event_id=any(${votes.map(e => e.event_id)}::uuid[])`;
            await tx.unsafe("alter table qna_private.helpfulness_events enable trigger qna_helpfulness_event_guard");
          }
          const history = await tx`select e.event_id from qna_private.acceptance_events e join qna_private.questions q using(question_id)
            where q.author_account_id=any(${accounts}::uuid[])`;
          if (history.length) {
            // Superuser-only synthetic cleanup, on the guarded loopback stack.
            // ALTER takes an exclusive lock; transactional re-enable/rollback
            // prevents any ordinary concurrent mutation bypass. Runtime RPCs
            // have no such privilege or trigger-bypass input.
            await tx`delete from qna_private.acceptance_state where question_id in (select question_id from qna_private.questions where author_account_id=any(${accounts}::uuid[]))`;
            await tx.unsafe("alter table qna_private.acceptance_events disable trigger qna_acceptance_event_guard");
            await tx`delete from qna_private.acceptance_events where event_id=any(${history.map(e => e.event_id)}::uuid[])`;
            await tx.unsafe("alter table qna_private.acceptance_events enable trigger qna_acceptance_event_guard");
          }
          await tx`delete from qna_private.answers where author_account_id=any(${accounts}::uuid[])`;
          await tx`delete from qna_private.evidence_uploads where author_account_id=any(${accounts}::uuid[])`;
          await tx`delete from qna_private.questions where author_account_id=any(${accounts}::uuid[])`;
          await tx`delete from qna_private.write_windows where account_id=any(${accounts}::uuid[])`;
          await tx`delete from auth_private.archive_nickname_reservations where account_id=any(${accounts}::uuid[])`;
          await tx`delete from auth_private.verification_proofs where application_id in(select application_id from auth_private.verification_applications where account_id=any(${accounts}::uuid[]))`;
          await tx`delete from auth_private.verification_events where subject_account_id=any(${accounts}::uuid[]) or actor_account_id=any(${accounts}::uuid[])`;
          await tx`delete from auth_private.verification_applications where account_id=any(${accounts}::uuid[])`;
          await tx`delete from auth_private.password_recoveries where account_id=any(${accounts}::uuid[])`;
          await tx`delete from auth_private.cleanup_jobs where account_id=any(${accounts}::uuid[])`;
          await tx`delete from public.account_profiles where account_id=any(${accounts}::uuid[])`;
          await tx`delete from auth_private.nickname_claims where account_id=any(${accounts}::uuid[])`;
          await tx`delete from auth_private.archive_identity where account_id=any(${accounts}::uuid[])`;
          await tx`delete from auth_private.member_verifications where account_id=any(${accounts}::uuid[])`;
          await tx`delete from auth_private.operational_restrictions where account_id=any(${accounts}::uuid[])`;
          await tx`delete from auth_private.account_capabilities where account_id=any(${accounts}::uuid[])`;
          await tx`delete from auth_private.accounts where account_id=any(${accounts}::uuid[])`;
        });
      }
      for (const id of providerIds) {
        const deleted = await admin.auth.admin.deleteUser(id);
        assert.ok(!deleted.error || deleted.error.code === "user_not_found");
      }
      console.log("PASS synthetic Q&A fixtures cleaned (content, evidence, reservations and Auth users only)");
    } finally { await sql.end(); }
  };
  try {
    for (let i = 0; i < 4; i++) {
      const email = `q13-${tag}-${i}@example.invalid`, nickname = `q${i}_${tag}`;
      const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
      assert.ok(created.data.user && !created.error); providerIds.push(created.data.user.id);
      const client = sdk(); assert.equal((await client.auth.signInWithPassword({ email, password })).error, null);
      const account = await requireAccount(client);
      users.push({ id: created.data.user.id, account_id: account.account_id, email, nickname, client });
      assert.equal((await client.rpc("set_my_nickname", { p_nickname: nickname })).error, null);
    }
    return { env, target, sql, admin, anon: sdk(), tag, password, users, cleanup };
  } catch (error) { await cleanup(); throw error; }
}
