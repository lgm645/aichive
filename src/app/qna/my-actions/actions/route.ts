import { NextRequest, NextResponse } from "next/server";
import { formResponse } from "../../../form-response";
import { routeAuth } from "../../../auth/context";
import { requireAccount } from "../../../../auth/account";
import { sameOriginMutation } from "../../../../auth/validation";
import { requestReconsideration } from "../../../../qna/moderation";
import { moderationForm } from "../../reports/request";
import { failureCode } from "../../reports/ui";

export async function POST(request: NextRequest) {
  const response = new NextResponse(null, { status: 303 }); response.headers.set("Cache-Control", "private, no-store, max-age=0");
  let origin = request.nextUrl.origin, code = "reconsideration_received";
  try {
    const { config, client } = routeAuth(request, response); origin = config.origin;
    sameOriginMutation(request.headers.get("origin"), origin); await requireAccount(client);
    const form = await moderationForm(request, "owner"); await requestReconsideration(client, { action_id: form.get("action_id"), explanation: form.get("explanation") });
  } catch (error) { code = failureCode(error); }
  response.headers.set("Location", new URL(`/qna/my-actions?message=${code}`, origin).href); return formResponse(request, response);
}
