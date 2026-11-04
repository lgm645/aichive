self.addEventListener("push", event => {
  let payload;
  try { payload = event.data.json(); } catch { return; }
  if (!payload || typeof payload.id !== "string" || !/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/.test(payload.id)) return;
  const body = payload.body === "내 답변에 새 댓글이 달렸어요." ? payload.body : "내 질문에 새 답변이 달렸어요.";
  event.waitUntil(self.registration.showNotification("AICHIVE", {
    body, tag: `aichive-${payload.id}`, icon: "/app-icon-192.png", data: { id: payload.id }
  }));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const id = event.notification.data?.id;
  if (typeof id !== "string" || !/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/.test(id)) return;
  const destination = new URL(`/account/notifications?event=${id}`, self.location.origin).href;
  event.waitUntil(self.clients.openWindow(destination));
});
