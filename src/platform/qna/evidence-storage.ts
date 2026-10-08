import "server-only";
import { createClient } from "@supabase/supabase-js";
import { authConfig, AuthConfigurationError } from "../auth/config";
import { evidencePolicy, validEvidenceBytes, type EvidenceStorage } from "./evidence-policy";

function objectId(id: string) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) throw new AuthConfigurationError();
  return id.toLowerCase();
}

// Only user-authorized random upload slots reach this narrow privileged adapter.
// Normal questions/answers and all reads still use caller JWTs, never this client.
export function evidenceStorage(env: Record<string, string | undefined>): EvidenceStorage {
  const config = authConfig(env), secret = env.SUPABASE_SECRET_KEY;
  if (!secret || secret.startsWith("replace-")) throw new AuthConfigurationError();
  const admin = createClient(config.url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
  return {
    put: async (id, image) => {
      if (!validEvidenceBytes(image.bytes, image.mimeType)) throw new AuthConfigurationError();
      const { error } = await admin.storage.from(evidencePolicy.bucket).upload(objectId(id), image.bytes,
        { contentType: image.mimeType, upsert: false, cacheControl: "0" });
      if (error) throw new AuthConfigurationError();
    },
    removeUnpublished: async id => {
      const { error } = await admin.storage.from(evidencePolicy.bucket).remove([objectId(id)]);
      if (error) throw new AuthConfigurationError();
    },
  };
}
