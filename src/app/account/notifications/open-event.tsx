"use client";
import { useEffect, useRef } from "react";

export function OpenEvent({ id }: { id: string }) {
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => { form.current?.requestSubmit(); }, []);
  return <form ref={form} action="/account/notifications/open" method="post">
    <input type="hidden" name="event" value={id} />
    <button type="submit">받은 알림 열기</button>
  </form>;
}
