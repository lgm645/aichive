import { NextRequest, NextResponse } from "next/server";
import { formResponse } from "../../../form-response";
import { routeAuth } from "../../../auth/context";
import { requireAccount } from "../../../../auth/account";
import { adminFields } from "../../../../auth/admin-freshness";
import { sameOriginMutation } from "../../../../auth/validation";
import { QnaError } from "../../../../qna/public";
import { finalizeHide, moderateReport, reportingAccess, reviewReconsideration } from "../../../../qna/moderation";
import { publicId } from "../../../../qna/validation";
import { moderationForm } from "../../reports/request";
import { failureCode } from "../../reports/ui";

export async function POST(request: NextRequest) {
  const response = new NextResponse(null, { status: 303 }); response.headers.set("Cache-Control", "private, no-store, max-age=0");
  let origin = request.nextUrl.origin, destination = "/qna/moderation", code = "moderation_updated";
  try {
    const { config, client } = routeAuth(request, response); origin = config.origin;
    sameOriginMutation(request.headers.get("origin"), origin); await requireAccount(client); if (!(await reportingAccess(client)).is_moderator) throw new QnaError("forbidden");
    const form = await moderationForm(request, "moderator"), operation = form.get("operation"), expected = Object.fromEntries(adminFields.map(key => [key, form.get(key)]));
    if (operation === "review_reconsideration" || operation === "close_reconsideration") {
      await reviewReconsideration(client, { ...expected, request_id: form.get("request_id"), expected_version: form.get("expected_version"), operation: operation === "review_reconsideration" ? "review" : "close", safe_reason: form.get("safe_reason"), internal_reason: form.get("internal_reason") }); code = "reconsideration_updated";
    } else {
      const caseId = publicId(form.get("case_id")); destination = `/qna/moderation/${caseId}`;
      const result = operation === "finalize_hide" ? await finalizeHide(client, { ...expected, action_id: form.get("action_id"), expected_version: form.get("expected_version") }) : await moderateReport(client, { ...expected, case_id: caseId, expected_version: form.get("expected_version"), operation, expected_visibility_version: form.get("expected_visibility_version"), hide_action_id: form.get("hide_action_id"), safe_reason: form.get("safe_reason"), internal_reason: form.get("internal_reason") });
      code = result.completion === "waiting" ? "moderation_waiting" : "moderation_updated";
    }
  } catch (error) { code = failureCode(error); }
  response.headers.set("Location", new URL(`${destination}?message=${code}`, origin).href); return formResponse(request, response);
}
