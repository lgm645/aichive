import type { PublicIdentity } from "../auth/public";

export const categories = { academic: "학사·행정", courses: "수업·수강", scholarships: "장학·지원", campus: "학교생활", other: "기타" } as const;
export type Category = keyof typeof categories;
export const answerTypes = { official: "공식자료 기반", experience: "직접 경험", opinion: "개인 의견" } as const;
export type AnswerType = keyof typeof answerTypes;
export const answerSorts = { newest: "최신순", helpful: "도움돼요 많은 순" } as const;
export type AnswerSort = keyof typeof answerSorts;
export type Helpfulness = "helpful" | "not_helpful";
export interface HelpfulnessCounts { helpful_count: number; not_helpful_count: number; }
export const currentnessOptions = { valid: "현재도 유효해요", changed: "지금은 달라요", inaccurate: "내용이 부정확해요" } as const;
export type Currentness = keyof typeof currentnessOptions;
export interface CurrentnessSummary {
  valid_count: number; changed_count: number; inaccurate_count: number;
  valid_latest_at: string | null; changed_latest_at: string | null; inaccurate_latest_at: string | null;
  first_changed_report_at: string | null; last_changed_report_at: string | null;
}
export const pageSize = 20;
export interface RevisionState { revision_id: string; revision_number: number; edited_at: string | null; }
export interface QuestionSummary extends RevisionState {
  question_id: string; title: string; excerpt: string; category: Category;
  author: PublicIdentity; created_at: string; is_mine: boolean; answer_count: number; has_replies: boolean;
}
export interface Question extends Omit<QuestionSummary, "excerpt"> { body: string; }
export interface Answer extends RevisionState, HelpfulnessCounts {
  currentness: CurrentnessSummary;
  answer_id: string; question_id: string; body: string; answer_type: AnswerType;
  source_description: string | null; experience_period: string | null; has_evidence: boolean;
  author: PublicIdentity; created_at: string; is_mine: boolean;
  my_helpfulness: Helpfulness | null; helpfulness_token: string | null;
}
export interface AnswerDetail extends Answer { answer_page: number; }
export interface QuestionPage { questions: QuestionSummary[]; has_more: boolean; page: number; page_size: number; }
export type MyPostView = "questions" | "answers";
export interface MyPost {
  question_id: string;
  answer_id: string | null;
  title: string;
  excerpt: string;
  created_at: string;
}
export interface MyPostPage { posts: MyPost[]; has_more: boolean; page: number; page_size: number; }
export interface AcceptedAnswer extends Answer { accepted_revision_id: string; accepted_at: string; changed_since_acceptance: boolean; }
export interface DetailPage { question: Question; answers: Answer[]; accepted_answer: AcceptedAnswer | null; acceptance_token: string | null; has_more: boolean; page: number; page_size: number; sort: AnswerSort; }
export interface RevisionSnapshot { revision_id: string; revision_number: number; revision_at: string; is_current: boolean; author: PublicIdentity; }
export interface QuestionRevision extends RevisionSnapshot { question_id: string; title: string; body: string; category: Category; }
export interface AnswerRevision extends RevisionSnapshot, HelpfulnessCounts {
  currentness: CurrentnessSummary;
  answer_id: string; question_id: string; body: string; answer_type: AnswerType;
  source_description: string | null; experience_period: string | null; has_evidence: boolean;
}
export interface HistoryPage<T> { question_id: string; created_at: string; current_revision_id: string; revisions: T[]; page: number; page_size: number; has_more: boolean; }
export type QuestionHistory = HistoryPage<QuestionRevision>;
export interface AnswerHistory extends HistoryPage<AnswerRevision> { answer_id: string; }
export type QnaErrorCode = "unavailable" | "invalid_input" | "invalid_evidence" | "not_found" | "hidden" | "unauthenticated" | "verification_required" | "restricted" | "withdrawn" | "profile_required" | "rate_limited" | "forbidden" | "conflict" | "topic_confirmation_required" | "has_answers" | "question_locked" | "timetable_unavailable";
export class QnaError extends Error { constructor(public readonly code: QnaErrorCode) { super(code); } }
export function attributionLabel(author: PublicIdentity) {
  return `${author.cohort === null ? "미인증" : `${author.cohort}학번`} · ${author.nickname}${author.withdrawn ? " · 탈퇴됨" : ""}`;
}
