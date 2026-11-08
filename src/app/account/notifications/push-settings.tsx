"use client";
import { useEffect, useRef, useState } from "react";
import styles from "./push-settings.module.css";

type Preferences = { answer: boolean; comment: boolean };
type DeviceState = "checking" | "ready" | "unsupported" | "unavailable";
async function save(input: object) {
  const response = await fetch("/api/activity", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input), signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error("저장하지 못했습니다.");
  return response.json();
}

function decodeKey(key: string) {
  const decoded = atob(key.replaceAll("-", "+").replaceAll("_", "/").padEnd(Math.ceil(key.length / 4) * 4, "="));
  return Uint8Array.from(decoded, char => char.charCodeAt(0));
}

export function PushSettings({ initial, publicKey }: { initial: Preferences; publicKey: string | undefined }) {
  const [preferences, setPreferences] = useState(initial), [enabledEndpoint, setEnabledEndpoint] = useState<string | null>(null);
  const [deviceState, setDeviceState] = useState<DeviceState>("checking"), [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false), lock = useRef(false);
  const enabled = enabledEndpoint !== null;
  useEffect(() => {
    if (!publicKey) return;
    if (!("serviceWorker" in navigator && "PushManager" in window && "Notification" in window)) {
      setDeviceState("unsupported");
      return;
    }
    let active = true;
    navigator.serviceWorker.getRegistration("/").then(async registration => {
      const subscription = await registration?.pushManager.getSubscription();
      const endpoint = subscription?.endpoint;
      const registered = endpoint && Notification.permission === "granted" &&
        await save({ operation: "device_status", endpoint }) === true;
      if (active) {
        setEnabledEndpoint(registered ? endpoint : null);
        setDeviceState("ready");
      }
    }).catch(() => { if (active) setDeviceState("unavailable"); });
    return () => { active = false; };
  }, [publicKey]);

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
      if (!publicKey || deviceState !== "ready") return;
      if (enabledEndpoint !== null) {
        await save({ operation: "device", endpoint: enabledEndpoint, enabled: false });
        setEnabledEndpoint(null); setStatus("이 기기의 푸시를 껐습니다.");
        try {
          const registration = await navigator.serviceWorker.getRegistration("/");
          const subscription = await registration?.pushManager.getSubscription();
          if (subscription?.endpoint === enabledEndpoint) await subscription.unsubscribe();
        } catch { /* The server has already disabled delivery for this endpoint. */ }
        return;
      }
      if (Notification.permission === "denied") throw new Error("이 사이트의 알림이 차단되어 있습니다. 브라우저의 사이트 설정에서 알림 권한을 바꾼 뒤 다시 켜 주세요.");
      if (await Notification.requestPermission() !== "granted") {
        throw new Error("알림을 허용하려면 휴대폰 또는 브라우저의 알림 설정을 확인해주세요.");
      }
      await navigator.serviceWorker.register("/activity-worker.js", { scope: "/" });
      const registration = await navigator.serviceWorker.ready;
      const previous = await registration.pushManager.getSubscription();
      const subscription = previous ?? await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: decodeKey(publicKey) });
      const keys = subscription.toJSON().keys;
      try { await save({ operation: "device", enabled: true, endpoint: subscription.endpoint, p256dh: keys?.p256dh, auth: keys?.auth }); }
      catch (error) { if (!previous) await subscription.unsubscribe().catch(() => false); throw error; }
      setEnabledEndpoint(subscription.endpoint); setStatus("이 기기의 푸시를 켰습니다.");
    });
  }

  useEffect(() => { if (location.hash === "#push-heading") document.getElementById("push-heading")?.closest("details")?.setAttribute("open", ""); }, []);
  return <section className={styles.settings} aria-labelledby="push-heading">
    <h2 id="push-heading">휴대폰 푸시</h2>
    {publicKey && deviceState === "ready" ? <label className={styles.device}>
      <span className={styles.deviceText}><strong>이 기기 푸시</strong><span id="device-push-help">푸시를 꺼도 알림함에서 확인할 수 있어요.</span></span>
      <span className={styles.deviceControl}>
        <span aria-hidden="true">{enabled ? "켜짐" : "꺼짐"}</span>
        <span className={styles.switch}>
          <input type="checkbox" role="switch" aria-label="이 기기 푸시" aria-describedby="device-push-help" checked={enabled} disabled={busy} onChange={toggleDevice} />
          <span className={styles.track} aria-hidden="true" />
        </span>
      </span>
    </label> : <p>{!publicKey ? "이 환경에서는 푸시를 아직 켤 수 없습니다."
      : deviceState === "checking" ? "이 기기의 푸시 상태를 확인하고 있어요."
      : deviceState === "unavailable" ? "푸시 상태를 확인하지 못했습니다. 페이지를 새로고침해 주세요."
      : "iPhone에서는 홈 화면에 AICHIVE를 추가한 뒤 실행해 주세요. 푸시를 지원하는 브라우저에서 알림을 켤 수 있습니다."}</p>}
    <p>{enabled ? preferences.answer || preferences.comment ? "이 기기에서 선택한 종류의 푸시를 받습니다." : "이 기기의 푸시는 켜져 있지만 받을 종류가 모두 꺼져 있습니다." : "이 기기의 푸시는 꺼져 있습니다. 받을 종류를 미리 선택해 둘 수 있습니다."}</p>
    <fieldset className={styles.preferences} disabled={busy}>
      <legend>받을 푸시 종류</legend>
      {(["answer", "comment"] as const).map(kind => <label key={kind} className={styles.preference}>
        <input type="checkbox" checked={preferences[kind]} onChange={event => {
          const next = { ...preferences, [kind]: event.currentTarget.checked };
          void update(async () => { await save({ operation: "preferences", kind, enabled: next[kind] }); setPreferences(next); setStatus("푸시 설정을 저장했습니다."); });
        }} />{kind === "answer" ? "내 질문의 새 답변" : "내 답변의 새 댓글"}
      </label>)}
    </fieldset>
    <p className={styles.status} role="status">{status}</p>
  </section>;
}
