import "server-only";
import { authConfig, AuthConfigurationError } from "../auth/config";
import type { EvidenceStorage } from "./evidence-policy";
import { putQnaEvidence, removeQnaUnpublishedEvidence } from "./evidence-vault";

// Only user-authorized random upload slots reach this narrow privileged adapter.
// SQL resolves slots to fresh physical paths. This adapter cannot publish an
// arbitrary bucket/path or delete attached current/historical archive evidence.
export function evidenceStorage(env: Record<string, string | undefined>): EvidenceStorage {
  authConfig(env);
  if (!env.SUPABASE_SECRET_KEY || env.SUPABASE_SECRET_KEY.startsWith("replace-")) throw new AuthConfigurationError();
  return {
    put: (id, image) => putQnaEvidence(env, id, image),
    removeUnpublished: id => removeQnaUnpublishedEvidence(env, id),
  };
}
