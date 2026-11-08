"use client";

import { useEffect, useRef, useState } from "react";
import type { SourcePage } from "../../../notices/public";
import { pageSize } from "../../../notices/public";
import { defaultSelectionLimit, filterCatalogPage, replaceVisibleSelection, type DefaultChoice } from "../../../notices/default-selection";
import styles from "../notices.module.css";

export function DefaultSourceSelector({ initialCatalog, defaults }: { initialCatalog: SourcePage; defaults: string[] }) {
  const [catalog, setCatalog] = useState(initialCatalog);
  const [selected, setSelected] = useState<DefaultChoice[]>(() => defaults.map(source_id =>
    initialCatalog.sources.find(s => s.source_id === source_id) ?? { source_id, display_name: source_id }));
  const [query, setQuery] = useState(""), [busy, setBusy] = useState(false);
  const [catalogError, setCatalogError] = useState(""), [selectionError, setSelectionError] = useState("");
  const pending = useRef<AbortController | null>(null);
  useEffect(() => () => pending.current?.abort(), []);
  const visible = filterCatalogPage(catalog.sources, query);
  const selectedIds = new Set(selected.map(s => s.source_id));

  async function go(page: number) {
    pending.current?.abort();
    const controller = new AbortController(); pending.current = controller;
    setBusy(true); setCatalogError("");
    try {
      const response = await fetch(`/notices/manage/catalog?page=${page}`, { credentials: "same-origin", cache: "no-store", signal: AbortSignal.any([controller.signal, AbortSignal.timeout(30000)]) });
      if (!response.ok) throw new Error("catalog unavailable");
      const next: SourcePage = await response.json();
      if (next.page !== page || next.page_size !== pageSize || !Array.isArray(next.sources) || next.sources.length > pageSize || typeof next.has_more !== "boolean") throw new Error("invalid catalog");
      if (pending.current !== controller) return;
      setCatalog(next);
      setSelected(current => current.map(s => next.sources.find(source => source.source_id === s.source_id) ?? s));
    } catch {
      if (!controller.signal.aborted && pending.current === controller) setCatalogError("출처 목록을 불러오지 못했습니다. 다시 시도해 주세요. 선택한 출처는 유지됩니다.");
    } finally {
      if (pending.current === controller) setBusy(false);
    }
  }

  return <div className={styles.defaultSelector} data-catalog-page={catalog.page} aria-busy={busy}>
    {selected.map(s => <input key={s.source_id} type="hidden" name="source_ids" value={s.source_id} />)}
    <label>현재 페이지 출처 검색<input type="search" maxLength={120} value={query} onChange={event => setQuery(event.target.value)} /></label>
    <p id="default-catalog-help" className={styles.muted}>출처는 페이지당 최대 {pageSize}개 표시합니다. 검색은 현재 페이지에 적용됩니다. 다른 페이지의 선택도 유지됩니다.</p>
    <label className={styles.defaultDesktop}>이 페이지의 기본 구독 출처 (여러 개 선택)
      <select data-default-catalog multiple size={6} disabled={busy} aria-describedby="default-catalog-help"
        value={visible.filter(s => selectedIds.has(s.source_id)).map(s => s.source_id)}
        onChange={event => {
          const chosen = [...event.target.selectedOptions].map(option => option.value);
          const result = replaceVisibleSelection(selected, visible, chosen);
          setSelectionError(result.limitReached ? `기본 구독은 최대 ${defaultSelectionLimit}개입니다. 기존 선택을 해제한 뒤 추가해 주세요. 현재 선택은 유지됩니다.` : "");
          setSelected(result.selection);
        }}>
        {visible.map(s => <option key={s.source_id} value={s.source_id}>{s.display_name} ({s.source_id})</option>)}
      </select>
    </label>
    <fieldset className={styles.defaultCheckboxes} disabled={busy} aria-describedby="default-catalog-help"><legend>기본 구독으로 지정할 출처</legend>{visible.map(source => <label key={source.source_id}>
      <input type="checkbox" checked={selectedIds.has(source.source_id)} onChange={event => {
        const chosen = visible.filter(item => item.source_id === source.source_id ? event.target.checked : selectedIds.has(item.source_id)).map(item => item.source_id);
        const result = replaceVisibleSelection(selected, visible, chosen);
        setSelectionError(result.limitReached ? `기본 구독은 최대 ${defaultSelectionLimit}개입니다. 기존 선택을 해제한 뒤 추가해 주세요.` : ""); setSelected(result.selection);
      }} /><span>{source.display_name}<small>{source.source_id}</small></span>
    </label>)}</fieldset>
    {!visible.length && <p role="status">{query ? "현재 페이지에 검색 결과가 없습니다. 검색어를 지우거나 다른 페이지를 확인해 주세요." : "이 페이지에 활성 출처가 없습니다."}</p>}
    <nav className={styles.nav} aria-label="기본 구독 출처 페이지">
      <button type="button" data-catalog-previous disabled={busy || catalog.page === 1} onClick={() => void go(catalog.page - 1)}>이전 출처</button>
      <span>{catalog.page}페이지</span>
      <button type="button" data-catalog-next disabled={busy || !catalog.has_more || catalog.page >= 10000} onClick={() => void go(catalog.page + 1)}>다음 출처</button>
    </nav>
    {busy && <p role="status">출처 목록을 불러오는 중입니다.</p>}
    {catalogError && <p role="alert">{catalogError}</p>}
    {selectionError && <p role="alert">{selectionError}</p>}
    <p>선택한 기본 구독 출처 ({selected.length}/{defaultSelectionLimit})</p>
    {!selected.length ? <p className={styles.muted}>선택한 출처가 없습니다.</p> : <ul aria-label="선택한 기본 구독 출처">
      {selected.map(s => <li key={s.source_id}><span>{s.display_name === s.source_id ? s.source_id : `${s.display_name} (${s.source_id})`}</span>{" "}
        <button type="button" data-default-remove={s.source_id} aria-label={`${s.display_name} 선택 해제`} onClick={() => {
          setSelected(current => current.filter(source => source.source_id !== s.source_id)); setSelectionError("");
        }}>선택 해제</button></li>)}
    </ul>}
  </div>;
}
