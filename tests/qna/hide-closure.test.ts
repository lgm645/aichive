import { freshAdminSQL } from "../auth/admin-form-fixture";
import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { userA, userB } from "../auth/database-fixture";
import { vaultFoundationFixture } from "./vault-foundation-fixture";

test("038 completed hide requires closure of every current and historical legacy image; retry preserves content and audit", async t => {
  const f = await vaultFoundationFixture();
  const query = async (sql: string, args: unknown[] = []) => (await f.db.query<{ value: any }>(sql, args)).rows[0].value;
  const user = async (who: string, sql: string, args: unknown[] = []) =>
    (await f.asUser(who, tx => tx.query<{ value: any }>(sql, args))).rows[0].value;
  const closed = (kind: string, id: string) => query("select qna_private.evidence_target_closed($1,$2) value", [kind, id]);
  const report = async (kind: string, id: string) => {
    await user(userA, "select public.submit_qna_report($1,$1,$2,'privacy','합성 신고') value", [kind, id]);
    const c = (await f.db.query<{ case_id: string; version: string }>("select case_id,version from qna_private.report_cases where target_kind=$1 and target_id=$2", [kind, id])).rows[0];
    return user(userB, freshAdminSQL("select public.moderate_qna_report($1,$2,'review',null,null) value"), [c.case_id, c.version]);
  };
  const hide = (c: any) => user(userB, freshAdminSQL("select public.moderate_qna_report($1,$2,'hide','안전한 사유','내부 사유') value"), [c.case_id,c.version]);
  const finish = (c: any, who = userB) => user(who, freshAdminSQL("select public.finalize_qna_hide($1,$2) value"), [c.action_id,c.version]);
  try {
    for (const name of ["202610110036_qna_report_moderation.sql", "202610110037_qna_moderation_public_boundary.sql", "202610110038_qna_hide_evidence_closure.sql"])
      await f.db.exec(await readFile("supabase/migrations/" + name, "utf8"));
    await f.db.query("insert into auth_private.account_capabilities values($1,'qna_moderator')", [f.reviewerAccount]);
    const answer = await report("answer", f.answer), question = await report("question", f.question);
    const pending = await hide(answer), parent = await hide(question);
    await t.test("legacy evidence cannot complete either answer or parent hide; callers cannot invoke the private closure helper", async () => {
      assert.equal(pending.completion, "waiting"); assert.equal(parent.completion, "waiting");
      assert.equal(await closed("answer",f.answer),false); assert.equal(await closed("question",f.question),false);
      for (const who of [null,userA,userB]) await assert.rejects(f.asUser(who, tx=>tx.query("select qna_private.evidence_target_closed('answer',$1)",[f.answer])), /permission denied/);
      assert.equal((await finish(pending)).completion,"waiting");
      assert.deepEqual(await query("select public.get_public_qna_answer($1) value",[f.answer]),{hidden:true,kind:"answer",answer_id:f.answer});
      assert.equal(await query("select count(*)::int value from qna_private.moderation_actions"),0);
    });
    await t.test("copy, verification, retirement and journal closure each matter; historical-only leftovers block parent completion", async () => {
      for (const [index,image] of [f.initial,f.replacement].entries()) {
        const path=await query("select vault_path value from qna_private.evidence_object_map where evidence_id=$1",[image.id]);
        await f.db.query("insert into storage.objects(bucket_id,name,metadata) values('qna-evidence-vault',$1,$2)",[path,JSON.stringify({mimetype:image.mimeType,size:image.bytes.length})]);
        await assert.rejects(f.asService(tx=>tx.query("select public.verify_qna_evidence_conversion($1,$2,$3,$4,$5)",[image.id,image.sha256,"0".repeat(64),image.bytes.length,image.mimeType])),/integrity/);
        assert.equal((await finish(parent)).completion,"waiting");
        await f.asService(tx=>tx.query("select public.verify_qna_evidence_conversion($1,$2,$2,$3,$4)",[image.id,image.sha256,image.bytes.length,image.mimeType]));
        await f.asService(tx=>tx.query("select public.retire_qna_evidence_conversion($1)",[image.id]));
        assert.equal((await finish(pending)).completion,"waiting");
        await f.db.query("delete from storage.objects where bucket_id='qna-evidence' and name=$1",[image.id]);
        assert.equal((await finish(parent)).completion,"waiting");
        await assert.rejects(f.asService(tx=>tx.query("select public.close_qna_evidence_conversion($1,false)",[image.id])),/closure incomplete/);
        await f.asService(tx=>tx.query("select public.close_qna_evidence_conversion($1,true)",[image.id]));
        assert.equal(await closed("answer",f.answer),index===1);
      }
    });
    await t.test("missing journal attestation, digest disagreement or missing permanent reservation cannot become complete", async () => {
      const original=await query("select copied_at value from qna_private.evidence_conversion_journal where evidence_id=$1",[f.initial.id]);
      await f.db.query("update qna_private.evidence_conversion_journal set copied_at=null where evidence_id=$1",[f.initial.id]);
      assert.equal((await finish(pending)).completion,"waiting");
      await f.db.query("update qna_private.evidence_conversion_journal set copied_at=$2 where evidence_id=$1",[f.initial.id,original]);
      await f.db.query("update qna_private.evidence_object_map set sha256=$2 where evidence_id=$1",[f.initial.id,"a".repeat(64)]);
      assert.equal((await finish(parent)).completion,"waiting");
      await f.db.query("update qna_private.evidence_object_map set sha256=$2 where evidence_id=$1",[f.initial.id,f.initial.sha256]);
      await f.db.query("delete from qna_private.retired_evidence_paths where object_name=$1",[f.initial.id]);
      assert.equal((await finish(pending)).completion,"waiting");
      await f.db.query("insert into qna_private.retired_evidence_paths(bucket_id,object_name) values('qna-evidence',$1)",[f.initial.id]);
    });
    await t.test("current capability and expected version gate finalization; successful replay adds no second audit", async () => {
      await f.db.query("delete from auth_private.account_capabilities where account_id=$1 and capability='qna_moderator'",[f.reviewerAccount]);
      await assert.rejects(finish(pending),/moderator required/);
      await f.db.query("insert into auth_private.account_capabilities values($1,'qna_moderator')",[f.reviewerAccount]);
      await assert.rejects(finish({...pending,version:f.question}),/Moderation conflict/);
      const done=await finish(pending); assert.equal(done.completion,"complete");
      assert.deepEqual(await finish(pending),done);
      assert.equal((await finish(parent)).completion,"complete");
      assert.equal(await query("select count(*)::int value from qna_private.moderation_actions"),2);
      assert.equal(await closed("user",f.answer),false);
      assert.deepEqual(await query(`select jsonb_build_object(
        'questions',(select jsonb_agg(to_jsonb(q)) from qna_private.questions q),
        'answers',(select jsonb_agg(to_jsonb(a)) from qna_private.answers a),
        'revisions',(select jsonb_agg(to_jsonb(r) order by revision_number) from qna_private.answer_revisions r)) value`),f.original);
    });
  } finally { await f.db.close(); }
});
