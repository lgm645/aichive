// Tab-scoped and short-lived. Callers supply allowlisted values, never FormData.
const prefix = "aichive-ui-draft-v1:";
const epochKey = "aichive-ui-draft-epoch";
export const draftEpochCookie = "aichive-draft-epoch";
export const draftSessionEvent = "aichive-draft-session-change";
export const draftLifetime = 60 * 60 * 1000;

export function draftEpochValue(value: string | undefined) {
  return value && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(value) ? value : "";
}

export function syncDraftEpoch() {
  let epoch = "";
  try {
    const cookie = document.cookie.split(";").map(value => value.trim()).find(value => value.startsWith(draftEpochCookie + "="));
    epoch = draftEpochValue(cookie?.slice(draftEpochCookie.length + 1));
  } catch { /* Browser storage and cookies are optional. */ }
  try {
    if ((sessionStorage.getItem(epochKey) ?? "") !== epoch) {
      clearDrafts();
      sessionStorage.setItem(epochKey, epoch);
    }
  } catch { /* Editing does not depend on storage. */ }
  return epoch;
}

function currentScope(scope: string) {
  const epoch = syncDraftEpoch();
  return !scope.startsWith("account:") || (scope.split(":")[2] ?? "") === epoch;
}

export function draftStorageKey(kind: string, scope: string) { return prefix + encodeURIComponent(scope) + ":" + kind; }
export function readDraft<T>(kind: string, scope: string, validate: (value: unknown) => value is T): T | null {
  try {
    if (!currentScope(scope)) return null;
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
  try {
    if (!currentScope(scope)) return;
    const data = JSON.stringify({ expires: Date.now() + draftLifetime, value });
    if (data.length <= 160000) sessionStorage.setItem(draftStorageKey(kind, scope), data);
  } catch { /* Storage is optional. Editing must work. */ }
}
export function removeDraft(kind: string, scope: string) { try { sessionStorage.removeItem(draftStorageKey(kind, scope)); } catch { /* Optional storage. */ } }
export function clearDrafts() {
  try { for (const key of Object.keys(sessionStorage)) if (key.startsWith(prefix)) sessionStorage.removeItem(key); } catch { /* Optional storage. */ }
}

