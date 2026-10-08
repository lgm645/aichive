"use client";
import { useEffect, useState } from "react";
import { answerTypes, type AnswerType } from "../../qna/public";
import styles from "./qna.module.css";

export function AnswerForm({ questionId, bodyMax }: { questionId: string; bodyMax: number }) {
  const [type, setType] = useState<AnswerType>("opinion"), [image, setImage] = useState<File | null>(null), [preview, setPreview] = useState(""), [pending, setPending] = useState(false);
  useEffect(() => {
    if (type !== "official" || !image || !["image/png", "image/jpeg"].includes(image.type)) { setPreview(""); return; }
    const url = URL.createObjectURL(image); setPreview(url); return () => URL.revokeObjectURL(url);
  }, [image, type]);
  return <form className={styles.form} method="post" action="/qna/actions" encType="multipart/form-data" onSubmit={() => setPending(true)} aria-label="답변 작성">
    <input type="hidden" name="operation" value="answer" /><input type="hidden" name="question_id" value={questionId} />
    <label>주 답변 유형<select name="answer_type" required value={type} onChange={event => { setType(event.target.value as AnswerType); setImage(null); }}>{Object.entries(answerTypes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
    {type === "experience" && <label>경험 시점<input name="experience_period" required maxLength={80} placeholder="예: 2026년, 2026-2학기" /></label>}
    {type === "official" && <><label>짧은 출처 설명<input name="source_description" required maxLength={300} placeholder="예: 경북대학교 학사공지" /></label>
      <label>근거 이미지<input name="evidence" type="file" accept="image/png,image/jpeg" required onChange={event => setImage(event.target.files?.[0] ?? null)} /><small className={styles.muted}>PNG/JPEG 1개, 최대 5 MB. 본인과 다른 사람의 개인정보를 가린 후 올려주세요.</small></label>
      {preview && <img className={styles.image} src={preview} alt="등록 전 근거 이미지 미리보기" />}</>}
    <label>답변 본문<textarea name="body" required maxLength={bodyMax} rows={8} /><small className={styles.muted}>최대 {bodyMax}자. 질문자도 자기 질문에 답할 수 있으며, 여러 답변을 남길 수 있습니다.</small></label>
    <p className={styles.muted}>답변은 공개 기록으로 보존되며 이 화면에서는 등록 후 수정·삭제할 수 없습니다.</p><button type="submit" disabled={pending}>{pending ? "등록 중…" : "답변 등록"}</button>
  </form>;
}
