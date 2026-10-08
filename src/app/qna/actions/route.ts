import { NextRequest, NextResponse } from "next/server";
import { routeAuth } from "../../auth/context";
import { sameOriginMutation } from "../../../auth/validation";
import { AuthError } from "../../../auth/public";
import { QnaError } from "../../../qna/public";
import { qnaForm } from "../../../qna/request";
import { createQuestion, createAnswer, requireWriter } from "../../../qna/write";
import { evidenceFile } from "../../../qna/evidence";
import { publicId } from "../../../qna/validation";
import { evidenceStorage } from "../../../platform/qna/evidence-storage";

export async function POST(request: NextRequest) {
  const response = new NextResponse(null, { status: 303 }); response.headers.set("Cache-Control", "private, no-store, max-age=0");
  let destination = "/qna", origin = request.nextUrl.origin;
  try {
    const { config, client } = routeAuth(request, response); origin = config.origin;
    sameOriginMutation(request.headers.get("origin"), origin); await requireWriter(client);
    const form = await qnaForm(request);
    if (form.get("operation") === "question") {
      destination = "/qna/new";
      const id = await createQuestion(client, { title: form.get("title"), body: form.get("body"), category: form.get("category") });
      destination = `/qna/${id}?message=question_created`;
    } else {
      const question_id = publicId(form.get("question_id")); destination = `/qna/${question_id}`;
      const file = form.get("evidence");
      if (file !== null && !(file instanceof File)) throw new QnaError("invalid_input");
      const image = file instanceof File && file.size ? await evidenceFile(file) : undefined;
      const id = await createAnswer(client, { question_id, body: form.get("body"), answer_type: form.get("answer_type"), source_description: form.get("source_description"), experience_period: form.get("experience_period") },
        image, image ? evidenceStorage(process.env) : undefined);
      destination += `?message=answer_created#answer-${id}`;
    }
  } catch (error) {
    const code = error instanceof QnaError ? error.code : error instanceof AuthError && ["unauthenticated", "withdrawn", "forbidden", "invalid_input"].includes(error.code) ? error.code : "unavailable";
    destination += `?message=${code}`;
  }
  response.headers.set("Location", new URL(destination, origin).href); return response;
}
