import { NextRequest, NextResponse } from "next/server";
import { formResponse } from "../../../form-response";
import { routeAuth } from "../../../auth/context";
import { requireAccount } from "../../../../auth/account";
import { sameOriginMutation } from "../../../../auth/validation";
import { submitReport, reportingAccess } from "../../../../qna/moderation";
import { QnaError } from "../../../../qna/public";
import { publicId } from "../../../../qna/validation";
import { moderationForm } from "../request";
import { failureCode } from "../ui";

export async function POST(request: NextRequest) {
  const response = new NextResponse(null, { status: 303 }); response.headers.set("Cache-Control", "private, no-store, max-age=0");
  let origin = request.nextUrl.origin, destination = "/qna/reports";
  try {
    const { config, client } = routeAuth(request, response); origin = config.origin;
    sameOriginMutation(request.headers.get("origin"), origin); await requireAccount(client);
    if (!(await reportingAccess(client)).can_report) throw new QnaError("restricted");
    const form = await moderationForm(request, "report");
    const contextId = publicId(form.get("context_id")), target = form.get("target_kind"), context = form.get("context_kind");
    if (["question", "answer", "user"].includes(target ?? "") && ["question", "answer"].includes(context ?? "")) destination = `/qna/reports/new?target_kind=${target}&context_kind=${context}&context_id=${contextId}`;
    await submitReport(client, { target_kind: target, context_kind: context, context_id: contextId, reason_code: form.get("reason_code"), explanation: form.get("explanation") });
    destination = "/qna/reports?message=report_received";
  } catch (error) { destination += `${destination.includes("?") ? "&" : "?"}message=${failureCode(error)}`; }
  response.headers.set("Location", new URL(destination, origin).href); return formResponse(request, response);
}
