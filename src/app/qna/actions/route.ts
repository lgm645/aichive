import { after, NextRequest, NextResponse } from "next/server";
import { formResponse, requestListContext } from "../../form-response";
import { routeAuth } from "../../auth/context";
import { sameOriginMutation } from "../../../auth/validation";
import { AuthError } from "../../../auth/public";
import { QnaError, type AnswerSort } from "../../../qna/public";
import { qnaForm } from "../../../qna/request";
import { createQuestion, createAnswer, requireWriter } from "../../../qna/write";
import { editQuestion, editAnswer, deleteQuestion } from "../../../qna/revisions";
import { setAcceptance } from "../../../qna/acceptance";
import { setHelpfulness } from "../../../qna/helpfulness";
import { setCurrentness } from "../../../qna/currentness";
import { answerDetail } from "../../../qna/read";
import { evidenceFile } from "../../../qna/evidence";
import { answerSort, publicId } from "../../../qna/validation";
import { evidenceStorage } from "../../../platform/qna/evidence-storage";
import { kickActivityPush } from "../../../activity/push";

export async function POST(request: NextRequest) {
  const response = new NextResponse(null, { status: 303 }); response.headers.set("Cache-Control", "private, no-store, max-age=0");
  let destination = "/qna", origin = request.nextUrl.origin, selectedSort: AnswerSort | undefined;
  try {
    const { config, client } = routeAuth(request, response); origin = config.origin;
    sameOriginMutation(request.headers.get("origin"), origin); await requireWriter(client);
    const form = await qnaForm(request);
    if (form.get("operation") === "question") {
      destination = "/qna/new";
      const id = await createQuestion(client, { title: form.get("title"), body: form.get("body"), category: form.get("category"), timetable_ids: form.get("timetable_ids") });
      destination = `/qna/${id}?message=question_created`;
    } else if (form.get("operation") === "set_currentness") {
      const question_id = publicId(form.get("question_id")); destination = `/qna/${question_id}`;
      selectedSort = answerSort(form.has("sort") ? form.get("sort") : undefined);
      const answer_id = publicId(form.get("answer_id"));
      await setCurrentness(client, { question_id, answer_id, expected_revision_id: form.get("expected_revision_id"),
        value: form.get("value") === "" ? null : form.get("value"), expected_token: form.get("expected_token") === "" ? null : form.get("expected_token") });
      const updated = await answerDetail(client, answer_id, question_id, selectedSort);
      destination += `?answers=${updated.answer_page}&sort=${selectedSort}&message=currentness_updated#answer-${answer_id}`;
    } else if (form.get("operation") === "set_helpfulness") {
      const question_id = publicId(form.get("question_id")); destination = `/qna/${question_id}`;
      selectedSort = answerSort(form.has("sort") ? form.get("sort") : undefined);
      const answer_id = publicId(form.get("answer_id"));
      await setHelpfulness(client, { question_id, answer_id, expected_revision_id: form.get("expected_revision_id"),
        value: form.get("value") === "" ? null : form.get("value"), expected_event_id: form.get("expected_event_id") === "" ? null : form.get("expected_event_id") });
      const updated = await answerDetail(client, answer_id, question_id, selectedSort);
      destination += `?answers=${updated.answer_page}&sort=${selectedSort}&message=helpfulness_updated#answer-${answer_id}`;
    } else if (form.get("operation") === "accept_answer" || form.get("operation") === "cancel_acceptance") {
      const question_id = publicId(form.get("question_id")); destination = `/qna/${question_id}`;
      selectedSort = answerSort(form.has("sort") ? form.get("sort") : undefined);
      const answer_id = form.get("operation") === "accept_answer" ? publicId(form.get("answer_id")) : null;
      await setAcceptance(client, { question_id, answer_id, expected_event_id: form.get("expected_event_id") === "" ? null : form.get("expected_event_id") });
      destination += answer_id ? `?sort=${selectedSort}&message=acceptance_updated#answer-${answer_id}` : `?sort=${selectedSort}&message=acceptance_cancelled`;
    } else if (form.get("operation") === "edit_question" || form.get("operation") === "delete_question") {
      const question_id = publicId(form.get("question_id")), expected_revision_id = publicId(form.get("expected_revision_id"));
      if (form.get("operation") === "delete_question") {
        destination = `/qna/${question_id}/delete`;
        await deleteQuestion(client, { question_id, expected_revision_id });
        const context = requestListContext(request);
        const list = new URL(/^\/qna(?:\/my-posts)?(?:\?|$)/.test(context) ? context : "/qna", origin);
        list.searchParams.set("message", "question_deleted");
        destination = list.pathname + list.search;
      } else {
        destination = `/qna/${question_id}/edit`;
        await editQuestion(client, { question_id, expected_revision_id, title: form.get("title"), body: form.get("body"), category: form.get("category"), preserve_topic: form.get("preserve_topic") === "confirmed" });
        destination = `/qna/${question_id}?message=question_updated`;
      }
    } else {
      const question_id = publicId(form.get("question_id")); destination = `/qna/${question_id}`;
      const editing = form.get("operation") === "edit_answer", answer_id = editing ? publicId(form.get("answer_id")) : undefined;
      if (editing) destination = `/qna/${question_id}/answers/${answer_id}/edit`;
      const file = form.get("evidence");
      if (file !== null && !(file instanceof File)) throw new QnaError("invalid_input");
      const image = file instanceof File && file.size ? await evidenceFile(file) : undefined;
      const input = { question_id, body: form.get("body"), answer_type: form.get("answer_type"), source_description: form.get("source_description"), experience_period: form.get("experience_period") };
      const storage = image ? evidenceStorage(process.env) : undefined;
      if (editing) {
        await editAnswer(client, { ...input, answer_id, expected_revision_id: form.get("expected_revision_id") }, image, storage);
        const updated = await answerDetail(client, answer_id, question_id);
        destination = `/qna/${question_id}?answers=${updated.answer_page}&message=answer_updated#answer-${answer_id}`;
      } else {
        const id = await createAnswer(client, input, image, storage); destination += `?message=answer_created#answer-${id}`;
        after(kickActivityPush);
      }
    }
  } catch (error) {
    const code = error instanceof QnaError ? error.code : error instanceof AuthError && ["unauthenticated", "withdrawn", "forbidden", "invalid_input"].includes(error.code) ? error.code : "unavailable";
    destination = `${destination.split("?")[0]}?message=${code}${selectedSort ? `&sort=${selectedSort}` : ""}`;
  }
  response.headers.set("Location", new URL(destination, origin).href); return formResponse(request, response);
}
