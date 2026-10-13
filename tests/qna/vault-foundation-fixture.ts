import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { databaseFixture, userA, userB } from "../auth/database-fixture";
import { png, jpeg } from "./image-fixtures";

// Synthetic memory SQL model through 035 only. Actual Storage bytes, HTTP
// completion and overlapping transactions are covered by the isolated suites.
export async function vaultFoundationFixture() {
  const f = await databaseFixture({ applyMigrations: false });
  try {
    const historical = f.migrations.filter(m => Number(m.name.split("_")[0]) <= 202610100034);
    if (historical.length !== 34) throw new Error("Protected 001–034 foundation required");
    for (const m of historical) await f.db.exec(m.sql);
    for (const [user, nickname] of [[userA, "볼트작성자"], [userB, "볼트검토자"]]) {
      await f.asUser(user, tx => tx.query("select public.ensure_my_account()"));
      await f.asUser(user, tx => tx.query("select public.set_my_nickname($1)", [nickname]));
    }
    await f.db.exec("update auth_private.member_verifications set state='verified',verified_cohort=26");
    const account = (await f.db.query<{ account_id: string }>("select account_id from auth_private.accounts where auth_user_id=$1", [userA])).rows[0].account_id;
    const reviewerAccount = (await f.db.query<{ account_id: string }>("select account_id from auth_private.accounts where auth_user_id=$1", [userB])).rows[0].account_id;
    const question = (await f.asUser(userA, tx => tx.query<{ id: string }>("select public.create_qna_question('기존 질문','기존 내용','academic') id"))).rows[0].id;
    const legacy = async (bytes: Uint8Array, mimeType: string) => {
      const id = (await f.asUser(userA, tx => tx.query<{ id: string }>("select public.begin_qna_evidence($1,$2,$3) id", [question, mimeType, bytes.length]))).rows[0].id;
      await f.db.query("insert into storage.objects(bucket_id,name,metadata) values('qna-evidence',$1,$2)", [id, JSON.stringify({ mimetype: mimeType, size: bytes.length })]);
      return { id, bytes, mimeType, sha256: createHash("sha256").update(bytes).digest("hex") };
    };
    const initial = await legacy(png, "image/png");
    const answer = (await f.asUser(userA, tx => tx.query<{ id: string }>("select public.create_qna_answer($1,'공식 원문','official','초기 출처',null,$2) id", [question, initial.id]))).rows[0].id;
    const revision = (await f.db.query<{ revision_id: string }>("select revision_id from qna_private.answers where answer_id=$1", [answer])).rows[0].revision_id;
    const replacement = await legacy(jpeg, "image/jpeg");
    const currentRevision = (await f.asUser(userA, tx => tx.query<{ id: string }>("select public.edit_qna_answer($1,$2,'새 공식 원문','official','새 출처',null,$3) id", [answer, revision, replacement.id]))).rows[0].id;
    const original = (await f.db.query<{ value: unknown }>(`select jsonb_build_object(
      'questions',(select jsonb_agg(to_jsonb(q)) from qna_private.questions q),
      'answers',(select jsonb_agg(to_jsonb(a)) from qna_private.answers a),
      'revisions',(select jsonb_agg(to_jsonb(r) order by revision_number) from qna_private.answer_revisions r)) value`)).rows[0].value;
    await f.db.exec(await readFile("supabase/migrations/202610110035_qna_evidence_vault.sql", "utf8"));
    const asService = <T>(operation: (tx: Parameters<Parameters<typeof f.db.transaction>[0]>[0]) => Promise<T>) => f.db.transaction(async tx => {
      await tx.exec("set local role service_role");
      return operation(tx);
    });
    return { ...f, account, reviewerAccount, question, answer, revision, currentRevision, initial, replacement, original, asService };
  } catch (error) { await f.db.close(); throw error; }
}
