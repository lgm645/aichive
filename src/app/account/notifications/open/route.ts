import { NextRequest, NextResponse } from "next/server";
import { routeAuth } from "../../../auth/context";
import { requireAccount } from "../../../../auth/account";
import { sameOriginMutation } from "../../../../auth/validation";
import { publicId } from "../../../../qna/validation";
import { qnaRPC } from "../../../../qna/read";
import { actionFields } from "../../../../activity/form";

export async function POST(request: NextRequest) {
  const response = new NextResponse(null, { status: 303 });
  let origin = request.nextUrl.origin, target = "/account/notifications?message=unavailable";
  try {
    const { client, config } = routeAuth(request, response); origin = config.origin;
    sameOriginMutation(request.headers.get("origin"), origin);
    await requireAccount(client);
    const form = await actionFields(request);
    const item = await qnaRPC(client, "read_my_activity", { p_id: publicId(form.get("event")) }) as Record<string, unknown>;
    const answer = `/qna/${publicId(item.question_id)}/answers/${publicId(item.answer_id)}`;
    if (item.comment_id === null) target = answer;
    else {
      const comment = publicId(item.comment_id);
      target = `${answer}/comments?focus=${comment}#comment-${comment}`;
    }
  } catch { /* Unavailable, hidden, or belongs to someone else. */ }
  response.headers.set("Location", new URL(target, origin).href);
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
