import { withListContext } from "../../../../../ui/list-context";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { answerDetail } from "../../../../../qna/read";
import { QnaError } from "../../../../../qna/public";
import { pageAuth } from "../../../../auth/context";
import { Message } from "../../../shared";

export default async function AnswerLink({ params, searchParams }: { params: Promise<{ id: string; answerId: string }>; searchParams:Promise<{returnTo?:string}> }) {
  const { id, answerId } = await params;
  let answer;
  try {
    answer = await answerDetail(await pageAuth(), answerId, id);
  } catch (error) {
    if (error instanceof QnaError && ["hidden", "not_found", "invalid_input"].includes(error.code)) notFound();
    return <><h1>답변 보기</h1><Message code="unavailable" /><Link href="/qna/my-posts?view=answers">내가 쓴 답변</Link></>;
  }
  redirect(withListContext(`/qna/${answer.question_id}?answers=${answer.answer_page}#answer-${answer.answer_id}`,(await searchParams).returnTo));
}

export const metadata = { title: "답변 보기 · AICHIVE" };
