// Tab-scoped and short-lived. Callers supply allowlisted values, never FormData.
const prefix = "aichive-ui-draft-v1:";
export const draftLifetime = 60 * 60 * 1000;
export function draftStorageKey(kind: string, scope: string) { return prefix + encodeURIComponent(scope) + ":" + kind; }
export function readDraft<T>(kind: string, scope: string, validate: (value: unknown) => value is T): T | null {
  try {
    const key = draftStorageKey(kind, scope), raw = sessionStorage.getItem(key);
    if (!raw || raw.length > 160000) return null;
    const entry: unknown = JSON.parse(raw);
    if (!entry || typeof entry !== "object" || !("expires" in entry) || !("value" in entry) || typeof entry.expires !== "number" || entry.expires <= Date.now() || entry.expires > Date.now() + draftLifetime || !validate(entry.value)) {
      sessionStorage.removeItem(key); return null;
    }
    return entry.value;
  } catch { return null; }
}
export function writeDraft(kind: string, scope: string, value: unknown) {
  try { const data = JSON.stringify({ expires: Date.now() + draftLifetime, value }); if (data.length <= 160000) sessionStorage.setItem(draftStorageKey(kind, scope), data); } catch { /* Storage is optional. Editing must work. */ }
}
export function removeDraft(kind: string, scope: string) { try { sessionStorage.removeItem(draftStorageKey(kind, scope)); } catch { /* Optional storage. */ } }
export function clearDrafts() {
  try { for (const key of Object.keys(sessionStorage)) if (key.startsWith(prefix)) sessionStorage.removeItem(key); } catch { /* Optional storage. */ }
}

