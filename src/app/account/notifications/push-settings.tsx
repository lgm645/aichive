"use client";
import { useEffect, useRef, useState } from "react";

type Preferences = { answer: boolean; comment: boolean };
async function save(input: object) {
  const response = await fetch("/api/activity", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input) });
  if (!response.ok) throw new Error("저장하지 못했습니다.");
  return response.json();
}

function decodeKey(key: string) {
  const decoded = atob(key.replaceAll("-", "+").replaceAll("_", "/").padEnd(Math.ceil(key.length / 4) * 4, "="));
  return Uint8Array.from(decoded, char => char.charCodeAt(0));
}

export function PushSettings({ initial, publicKey }: { initial: Preferences; publicKey: string | undefined }) {
  const [preferences, setPreferences] = useState(initial), [enabled, setEnabled] = useState(false);
  const [supported, setSupported] = useState<boolean | null>(null), [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false), lock = useRef(false);
  useEffect(() => {
    const available = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
    setSupported(available);
    if (available) navigator.serviceWorker.getRegistration("/").then(async registration => {
      const existing = await registration?.pushManager.getSubscription();
      if (existing && Notification.permission === "granted") {
        setEnabled(await save({ operation: "device_status", endpoint: existing.endpoint }) === true);
      }
    }).catch(() => {});
  }, []);

  async function update(action: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true); setStatus("");
    try { await action(); }
    catch (error) { setStatus(error instanceof Error ? error.message : "저장하지 못했습니다."); }
    finally { lock.current = false; setBusy(false); }
  }

  function toggleDevice() {
    void update(async () => {
      if (!publicKey || !supported) return;
      if (!enabled && await Notification.requestPermission() !== "granted") {
        throw new Error("알림을 허용하려면 휴대폰 또는 브라우저의 알림 설정을 확인해주세요.");
      }
      await navigator.serviceWorker.register("/activity-worker.js", { scope: "/" });
      const registration = await navigator.serviceWorker.ready;
      const previous = await registration.pushManager.getSubscription();
      if (enabled && previous) {
        await save({ operation: "device", endpoint: previous.endpoint, enabled: false });
        await previous.unsubscribe().catch(() => false);
        setEnabled(false); setStatus("이 기기의 푸시를 껐습니다.");
        return;
      }
      const subscription = previous ?? await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: decodeKey(publicKey) });
      const keys = subscription.toJSON().keys;
      try { await save({ operation: "device", enabled: true, endpoint: subscription.endpoint, p256dh: keys?.p256dh, auth: keys?.auth }); }
      catch (error) { if (!previous) await subscription.unsubscribe().catch(() => false); throw error; }
      setEnabled(true); setStatus("이 기기의 푸시를 켰습니다.");
    });
  }

  return <section aria-labelledby="push-heading">
    <h2 id="push-heading">휴대폰 푸시</h2>
    <p>푸시를 꺼도 아래 알림함에서 확인할 수 있어요.</p>
    <fieldset disabled={busy}>
      <legend>받을 푸시 종류</legend>
      {(["answer", "comment"] as const).map(kind => <label key={kind} className="activityPreference">
        <input type="checkbox" checked={preferences[kind]} onChange={event => {
          const next = { ...preferences, [kind]: event.currentTarget.checked };
          void update(async () => { await save({ operation: "preferences", kind, enabled: next[kind] }); setPreferences(next); setStatus("푸시 설정을 저장했습니다."); });
        }} />{kind === "answer" ? "내 질문의 새 답변" : "내 답변의 새 댓글"}
      </label>)}
    </fieldset>
    {publicKey && supported ? <button type="button" disabled={busy} onClick={toggleDevice}>{enabled ? "이 기기 푸시 끄기" : "이 기기 푸시 켜기"}</button> :
      <p>{publicKey ? "iPhone에서는 홈 화면에 AICHIVE를 추가한 뒤 실행해 주세요. 푸시를 지원하는 브라우저에서 알림을 켤 수 있습니다." : "이 환경에서는 푸시를 아직 켤 수 없습니다."}</p>}
    <p role="status">{status}</p>
  </section>;
}
