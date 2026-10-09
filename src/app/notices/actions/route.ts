import { NextRequest, NextResponse } from "next/server";
import { routeAuth } from "../../auth/context";
import { requireAccount } from "../../../auth/account";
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
  let destination = "/notices/sources", origin = request.nextUrl.origin, message: string;
  try {
    const { config, client } = routeAuth(request, response); origin = config.origin;
    sameOriginMutation(request.headers.get("origin"), origin); await requireAccount(client);
    const form = await noticeForm(request), operation = form.get("operation");
    const value = (fields: string[]) => Object.fromEntries(fields.map(key => [key, form.get(key) ?? ""]));
    if (operation === "subscribe" || operation === "unsubscribe") {
      const source_id = opaqueId(form.get("source_id"), 128); destination = sourcePath(source_id);
      await setSubscription(client, { source_id, subscribed: operation === "subscribe" }); message = operation === "subscribe" ? "subscribed" : "unsubscribed";
    } else if (operation === "request") {
      destination = "/notices/requests"; await createRequest(client, value(["name", "url", "reason", "notes"])); message = "request_created";
    } else if (operation === "cancel_request") {
      destination = "/notices/requests"; await cancelRequest(client, value(["request_id"])); message = "request_cancelled";
    } else if (operation === "review_request") {
      destination = "/notices/manage"; await reviewRequest(client, value(["request_id", "state", "public_reason", "source_id"])); message = "saved";
    } else if (operation === "source") {
      destination = sourcePath(opaqueId(form.get("source_id"), 128)); await manageSource(client, value(["source_id", "display_name", "public_url", "description", "category", "state", "reason"])); message = "saved";
    } else if (operation === "defaults") {
      destination = "/notices/manage";
      const ids = form.get("source_ids");
      if (typeof ids !== "string") throw new NoticeError("invalid_input");
      await setDefaults(client, { source_ids: ids === "" ? [] : opaqueId(ids, 6450).split(","), reason: form.get("reason") }); message = "saved";
    } else throw new NoticeError("invalid_input");
  } catch (error) { message = messageCode(error); }
  const url = new URL(destination, origin); url.searchParams.set("message", message);
  response.headers.set("Location", url.href); return response;
}
