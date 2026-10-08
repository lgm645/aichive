import type { PublicIdentity } from "../auth/public";

export const categories = { academic: "학사·행정", courses: "수업·수강", scholarships: "장학·지원", campus: "학교생활", other: "기타" } as const;
export type Category = keyof typeof categories;
export const answerTypes = { official: "공식자료 기반", experience: "직접 경험", opinion: "개인 의견" } as const;
export type AnswerType = keyof typeof answerTypes;
export const pageSize = 20;
export interface QuestionSummary {
  question_id: string; title: string; excerpt: string; category: Category;
  author: PublicIdentity; created_at: string; is_mine: boolean; answer_count: number;
}
export interface Question extends Omit<QuestionSummary, "excerpt"> { body: string; }
export interface Answer {
  answer_id: string; question_id: string; body: string; answer_type: AnswerType;
  source_description: string | null; experience_period: string | null; has_evidence: boolean;
  author: PublicIdentity; created_at: string; is_mine: boolean;
}
export interface QuestionPage { questions: QuestionSummary[]; has_more: boolean; page: number; page_size: number; }
export interface DetailPage { question: Question; answers: Answer[]; has_more: boolean; page: number; page_size: number; }
export type QnaErrorCode = "unavailable" | "invalid_input" | "invalid_evidence" | "not_found" | "unauthenticated" | "verification_required" | "restricted" | "withdrawn" | "profile_required" | "rate_limited" | "forbidden";
export class QnaError extends Error { constructor(public readonly code: QnaErrorCode) { super(code); } }
export function attributionLabel(author: PublicIdentity) {
  return `${author.cohort === null ? "미인증" : `${author.cohort}학번`} · ${author.nickname}${author.withdrawn ? " · 탈퇴됨" : ""}`;
}
