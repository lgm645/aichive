import type { NoticeSource } from "./public";

// This is the selection limit, independent of the catalog's page size.
export const defaultSelectionLimit = 50;
export type DefaultChoice = Pick<NoticeSource, "source_id" | "display_name">;

export function replaceVisibleSelection(selected: DefaultChoice[], visible: DefaultChoice[], chosenIds: string[]) {
  const visibleIds = new Set(visible.map(s => s.source_id)), chosen = new Set(chosenIds);
  const retained = selected.filter(s => !visibleIds.has(s.source_id) || chosen.has(s.source_id));
  const retainedIds = new Set(retained.map(s => s.source_id));
  const selection = [...retained, ...visible.filter(s => chosen.has(s.source_id) && !retainedIds.has(s.source_id))];
  if (selection.length > defaultSelectionLimit) return { selection: selected, limitReached: true };
  return { selection, limitReached: false };
}

export function filterCatalogPage(sources: DefaultChoice[], query: string) {
  const nameQuery = query.normalize("NFC").trim().toLowerCase();
  return sources.filter(s => s.display_name.normalize("NFC").toLowerCase().includes(nameQuery) || s.source_id.includes(query));
}
