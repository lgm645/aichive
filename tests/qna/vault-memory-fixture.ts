import type { PGlite } from "@electric-sql/pglite";
import { createHash } from "node:crypto";

// Synthetic Storage metadata only. Provider suites separately upload/download
// and hash the actual bytes through Supabase Storage.
export async function readyEvidenceObject(db: Pick<PGlite, "query">, id: string, bytes: Uint8Array, mimeType = "image/png") {
  const allocation = (await db.query<{ value: { object_name: string } }>("select public.allocate_qna_evidence_object($1) value", [id])).rows[0].value;
  await db.query("insert into storage.objects(bucket_id,name,metadata) values('qna-evidence-vault',$1,$2)", [allocation.object_name, JSON.stringify({ mimetype: mimeType, size: bytes.length })]);
  await db.query("select public.confirm_qna_evidence_object($1,$2)", [id, createHash("sha256").update(bytes).digest("hex")]);
  return allocation.object_name;
}
