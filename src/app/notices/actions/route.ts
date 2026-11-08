import { NextRequest, NextResponse } from "next/server";
import { formResponse } from "../../form-response";
import { routeAuth } from "../../auth/context";
import { requireAccount } from "../../../auth/account";
import { resourceAdminFields } from "../../../auth/admin-freshness";
import { sameOriginMutation } from "../../../auth/validation";
import { noticeForm } from "../../../notices/request";
import { setSubscription } from "../../../notices/subscriptions";
import { cancelRequest, createRequest } from "../../../notices/requests";
import { manageSource, reviewRequest, setDefaults } from "../../../notices/management";
import { NoticeError } from "../../../notices/public";
import { opaqueId } from "../../../notices/validation";
import { messageCode, sourcePath } from "../../../notices/navigation";

export async function POST(request: NextRequest) {
  const response = new NextResponse(null, { status: 303 }); response.headers.set("Cache-Control", "private, no-store, max-age=0");
  response.headers.set("Vary", "Accept");
  const json = request.headers.get("accept") === "application/json";
  let subscribed: boolean | undefined;
  let status = 200;
  let destination = "/notices/sources", origin = request.nextUrl.origin, message: string;
  try {
    const { config, client } = routeAuth(request, response); origin = config.origin;
    sameOriginMutation(request.headers.get("origin"), origin); await requireAccount(client);
    const form = await noticeForm(request), operation = form.get("operation");
    if (json && operation !== "subscribe" && operation !== "unsubscribe") throw new NoticeError("invalid_input");
    const value = (fields: string[]) => Object.fromEntries(fields.map(key => [key, form.get(key) ?? ""]));
    if (operation === "subscribe" || operation === "unsubscribe") {
      const source_id = opaqueId(form.get("source_id"), 128); destination = sourcePath(source_id);
      subscribed = await setSubscription(client, { source_id, subscribed: operation === "subscribe" }); message = subscribed ? "subscribed" : "unsubscribed";
    } else if (operation === "request") {
      destination = "/notices/requests"; await createRequest(client, value(["name", "url", "reason", "notes"])); message = "request_created";
    } else if (operation === "cancel_request") {
      destination = "/notices/requests"; await cancelRequest(client, value(["request_id"])); message = "request_cancelled";
    } else if (operation === "review_request") {
      destination = "/notices/manage"; await reviewRequest(client, value(["request_id", "state", "public_reason", "source_id", ...resourceAdminFields])); message = "saved";
    } else if (operation === "source") {
      destination = sourcePath(opaqueId(form.get("source_id"), 128)); await manageSource(client, value(["source_id", "display_name", "public_url", "description", "category", "state", "reason", ...resourceAdminFields])); message = "saved";
    } else if (operation === "defaults") {
      destination = "/notices/manage";
      await setDefaults(client, { source_ids: form.getAll("source_ids"), reason: form.get("reason"), ...value([...resourceAdminFields]) }); message = "saved";
    } else throw new NoticeError("invalid_input");
  } catch (error) {
    message = messageCode(error);
    status = message === "unauthenticated" ? 401 : ["withdrawn", "forbidden", "restricted", "verification_required"].includes(message) ? 403
      : message === "rate_limited" ? 429 : message === "not_found" ? 404 : message === "invalid_input" ? 400 : 503;
  }
  if (json) return NextResponse.json({ message, ...(status === 200 ? { subscribed } : {}) }, { status, headers: response.headers });
  const url = new URL(destination, origin); url.searchParams.set("message", message);
  response.headers.set("Location", url.href); return formResponse(request, response);
}
