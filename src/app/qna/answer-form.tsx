"use client";

import { FieldError } from "../../ui/form-feedback";
import { useEffect, useState } from "react";
import { answerTypes, type AnswerType, type Answer } from "../../qna/public";
import styles from "./qna.module.css";
import { ResilientForm } from "../../ui/resilient-form";

export function AnswerForm({ questionId, bodyMax, answer }: { questionId: string; bodyMax: number; answer?: Answer }) {
  const [type, setType] = useState<AnswerType>(answer?.answer_type ?? "opinion"), [image, setImage] = useState<File | null>(null), [preview, setPreview] = useState("");
  const imageError = image && (!["image/png", "image/jpeg"].includes(image.type) ? "PNG 또는 JPEG 이미지를 선택해 주세요." : image.size > 5 * 1024 * 1024 ? "이미지는 최대 5 MB까지 올릴 수 있습니다." : "");
  useEffect(() => {
    if (type !== "official" || !image || !["image/png", "image/jpeg"].includes(image.type)) { setPreview(""); return; }
    const url = URL.createObjectURL(image); setPreview(url); return () => URL.revokeObjectURL(url);
  }, [image, type]);
  return <ResilientForm className={styles.form} method="post" action="/qna/actions" encType="multipart/form-data" aria-label={answer ? "답변 수정" : "답변 작성"}>
    <input type="hidden" name="operation" value={answer ? "edit_answer" : "answer"} /><input type="hidden" name="question_id" value={questionId} />
    {answer && <><input type="hidden" name="answer_id" value={answer.answer_id} /><input type="hidden" name="expected_revision_id" value={answer.revision_id} />
      <p className={styles.muted}>내용을 바꾸면 오타 수정도 새 버전으로 저장하고 도움 평가와 정보 평가를 0부터 시작합니다. 새 버전의 변경 제보 이력도 처음부터 시작합니다. 이전 버전의 내용·평가·제보 시각은 수정 이력에서 확인할 수 있습니다. 같은 내용의 재저장은 기존 평가와 제보 시각을 유지합니다.</p></>}
    <label>답변의 근거<select name="answer_type" aria-describedby="answer-type-help" required value={type} onChange={event => { setType(event.target.value as AnswerType); setImage(null); }}>{Object.entries(answerTypes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><FieldError name="answer_type"/></label>
    <p id="answer-type-help" className={styles.muted}>{type === "official" ? "공식 안내를 근거로 답합니다. 출처 설명과 근거 이미지가 필요합니다." : type === "experience" ? "직접 겪은 경험을 공유합니다. 언제의 경험인지 함께 적어 주세요." : "개인 의견이나 제안을 나눕니다. 확인한 사실과 의견을 구분해 적어 주세요."}</p>
    {type === "experience" && <label>경험 시점<input name="experience_period" required maxLength={80} defaultValue={answer?.experience_period ?? ""} placeholder="예: 2026년, 2026-2학기" /><FieldError name="experience_period"/></label>}
    {type === "official" && <><label>짧은 출처 설명<input name="source_description" required maxLength={300} defaultValue={answer?.source_description ?? ""} placeholder="예: 경북대학교 학사공지" /><FieldError name="source_description"/></label>
      {answer?.has_evidence && <><p className={styles.muted}>새 이미지를 선택하지 않으면 기존 근거를 유지합니다. 교체 전 근거도 공개 수정 이력에 남습니다.</p><img className={styles.image} src={`/qna/evidence/${answer.answer_id}?revision=${answer.revision_id}`} alt="기존 공식자료 근거 이미지" /></>}
      <label>근거 이미지<input name="evidence" type="file" accept="image/png,image/jpeg" data-max-bytes={5*1024*1024} required={!answer?.has_evidence} onChange={event => setImage(event.target.files?.[0] ?? null)} /><FieldError name="evidence"/><small className={styles.muted}>PNG/JPEG 1개, 최대 5 MB. 본인과 다른 사람의 개인정보를 가린 후 올려주세요.</small></label>
      {imageError && <p role="alert">{imageError} 다른 파일을 선택해 주세요.</p>}
      {preview && !imageError && <img className={styles.image} src={preview} alt="등록 전 근거 이미지 미리보기" />}</>}
    <label>답변 본문<textarea name="body" required maxLength={bodyMax} rows={8} defaultValue={answer?.body ?? ""} /><FieldError name="body"/><small className={styles.muted}>최대 {bodyMax}자. 질문자도 자기 질문에 답할 수 있으며, 여러 답변을 남길 수 있습니다.</small></label>
    <p className={styles.muted}>답변과 수정 전 내용은 공개 기록으로 보존됩니다. 답변은 직접 삭제할 수 없습니다. 개인정보를 포함하지 않도록 확인해주세요.</p><button type="submit" disabled={!!imageError}>{answer ? "답변 수정 저장" : "답변 등록"}</button>
  </ResilientForm>;
}
