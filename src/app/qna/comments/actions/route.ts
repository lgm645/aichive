import { after, NextRequest, NextResponse } from "next/server";
import { formResponse } from "../../../form-response";
import { routeAuth } from "../../../auth/context";
import { requireAccount } from "../../../../auth/account";
import { sameOriginMutation } from "../../../../auth/validation";
import { AuthError } from "../../../../auth/public";
import { qnaRPC } from "../../../../qna/read";
import { QnaError } from "../../../../qna/public";
import { normalizedText, publicId } from "../../../../qna/validation";
import { kickActivityPush } from "../../../../activity/push";
import { actionFields } from "../../../../activity/form";

export async function POST(request: NextRequest) {
  const response = new NextResponse(null, { status: 303 });
  let origin = request.nextUrl.origin, path = "/qna", message: string;
  try {
    const { client, config } = routeAuth(request, response); origin = config.origin;
    sameOriginMutation(request.headers.get("origin"), origin);
    await requireAccount(client);
    const form = await actionFields(request);
    const question = publicId(form.get("question")), answer = publicId(form.get("answer"));
    path = `/qna/${question}/answers/${answer}/comments`;
    if (form.get("operation") === "create") {
      const comment = publicId(await qnaRPC(client, "create_qna_comment", {
        p_question: question, p_answer: answer, p_body: normalizedText(form.get("body"), 2000), p_request: publicId(form.get("request")),
      }));
      after(kickActivityPush);
      message = `comment_created&focus=${comment}#comment-${comment}`;
    } else if (form.get("operation") === "delete") {
      await qnaRPC(client, "delete_my_qna_comment", { p_answer: answer, p_comment: publicId(form.get("comment")) });
      message = "comment_deleted";
    } else throw new QnaError("invalid_input");
  } catch (error) {
    message = error instanceof QnaError || error instanceof AuthError ? error.code : "unavailable";
  }
  response.headers.set("Location", new URL(`${path}?message=${message}`, origin).href);
  response.headers.set("Cache-Control", "private, no-store");
  return formResponse(request, response);
}
