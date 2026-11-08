"use client";

import { useEffect, useRef, useState } from "react";
import { FieldError } from "../../../ui/form-feedback";

export function SourceRequestDecision({ reviewing, sources }: { reviewing: boolean; sources: Array<{ source_id: string; display_name: string }> }) {
  const initial = reviewing ? "planned" : "supported";
  const source = useRef<HTMLSelectElement>(null);
  const [decision, setDecision] = useState<string | null>(null);
  // Native submissions retain the server's conditional validation before hydration.
  useEffect(() => { setDecision(initial); }, [initial]);
  useEffect(() => {
    source.current?.dispatchEvent(new Event("input", { bubbles: true }));
  }, [decision]);
  return <>
    <label>결정<select name="state" defaultValue={initial} onChange={event => setDecision(event.target.value)}>
      <option value={initial}>{reviewing ? "지원 예정" : "지원됨"}</option><option value="rejected">반려됨</option>
    </select><FieldError name="state"/></label>
    <label>실제 등록 출처 (지원됨일 때)<select ref={source} name="source_id" required={decision === "supported"}>
      <option value="">선택하지 않음</option>{sources.map(source => <option key={source.source_id} value={source.source_id}>{source.display_name}</option>)}
    </select><FieldError name="source_id"/></label>
  </>;
}
