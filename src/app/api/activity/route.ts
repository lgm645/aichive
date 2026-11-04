import { NextRequest, NextResponse } from "next/server";
import { routeAuth } from "../../auth/context";
import { requireAccount } from "../../../auth/account";
import { AuthError } from "../../../auth/public";
import { sameOriginMutation } from "../../../auth/validation";
import { pushEndpoint } from "../../../activity/push-endpoint";
import { createHash } from "node:crypto";

function ids(input: unknown): string[] {
  if (!Array.isArray(input) || input.length > 100 || input.some(id => typeof id !== "string" || id.length < 1 || id.length > 512)) throw new TypeError();
  return input;
}

async function boundedJson(request: Request) {
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json" || !request.body) throw new TypeError();
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let text = "", bytes = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.length;
      if (bytes > 65536) { await reader.cancel(); throw new TypeError(); }
      text += decoder.decode(value, { stream: true });
    }
  } finally { reader.releaseLock(); }
  return JSON.parse(text + decoder.decode()) as Record<string, unknown>;
}

export async function POST(request: NextRequest) {
  const response = new NextResponse();
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  const reply = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: response.headers });
  try {
    const { client, config } = routeAuth(request, response);
    sameOriginMutation(request.headers.get("origin"), config.origin);
    await requireAccount(client);
    const body = await boundedJson(request);
    let name: string, args: Record<string, unknown>, device: { endpoint: string; enabled: boolean } | undefined;
    switch (body.operation) {
      case "reads": name = "get_my_activity_reads"; args = { p_notices: ids(body.notices), p_questions: ids(body.questions) }; break;
      case "read":
        if ((body.kind !== "notice" && body.kind !== "question") || typeof body.id !== "string") return reply({}, 400);
        name = "mark_activity_read"; args = { p_kind: body.kind, p_id: ids([body.id])[0] }; break;
      case "device":
        if (typeof body.enabled !== "boolean") return reply({}, 400);
        device = { endpoint: pushEndpoint(body.endpoint), enabled: body.enabled };
        name = "save_my_push_device"; args = { p_endpoint: device.endpoint, p_enabled: device.enabled,
          p_p256dh: typeof body.p256dh === "string" ? body.p256dh : null, p_auth: typeof body.auth === "string" ? body.auth : null }; break;
      case "device_status": name = "has_my_push_device"; args = { p_endpoint: pushEndpoint(body.endpoint) }; break;
      case "preferences":
        if ((body.kind !== "answer" && body.kind !== "comment") || typeof body.enabled !== "boolean") return reply({}, 400);
        name = "set_my_push_settings"; args = { p_answer: body.kind === "answer" ? body.enabled : null,
          p_comment: body.kind === "comment" ? body.enabled : null }; break;
      default: return reply({}, 400);
    }
    const { data, error } = await client.rpc(name, args);
    if (error) return reply({}, error.code === "22023" ? 400 : 503);
    if (device) response.cookies.set("aichive-push-device", device.enabled ? createHash("sha256").update(device.endpoint).digest("hex") : "",
      { path: "/", httpOnly: true, sameSite: "lax", secure: config.origin.startsWith("https:"), maxAge: device.enabled ? 31536000 : 0 });
    return reply(data ?? {});
  } catch (error) {
    if (error instanceof AuthError) return reply({}, error.code === "unauthenticated" ? 401 : error.code === "unavailable" ? 503 : 403);
    if (error instanceof TypeError || error instanceof SyntaxError || (error instanceof Error && error.message === "Invalid endpoint")) return reply({}, 400);
    return reply({}, 503);
  }
}
