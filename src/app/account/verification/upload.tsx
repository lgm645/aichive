'use client';

import { FieldError } from "../../../ui/form-feedback";
import {useEffect,useState} from 'react';
import { ResilientForm } from '../../../ui/resilient-form';
import {proofPolicy} from '../../../platform/auth/verification-config';
export function ProofUpload({next}:{next?:string}){
  const [file,setFile]=useState<File|null>(null),[preview,setPreview]=useState<string|null>(null);
  useEffect(()=>{if(!file){setPreview(null);return;}const url=URL.createObjectURL(file);setPreview(url);return()=>URL.revokeObjectURL(url);},[file]);
  return <ResilientForm action={'/account/verification/actions'+(next?'?next='+encodeURIComponent(next):'')} method='post' encType='multipart/form-data'>
    <input type='hidden' name='operation' value='submit'/>
    <label>구성원 유형<select name='eligibility' required><option value='current_student'>현재 인공지능전공 재학생</option><option value='incoming_student'>입학·등록이 확인된 인공지능전공 신입생</option></select><FieldError name="eligibility"/></label>
    <p>본인과 인공지능전공 소속, 재학 또는 입학·등록 사실을 확인할 수 있는 자료를 제출해 주세요. 신입생은 학생증이 없어도 신청할 수 있습니다. 심사에 불필요한 개인정보·전체 학번·주소 등은 가려 주세요.</p>
    <label>증빙 파일<input type='file' name='proof' accept={proofPolicy.mimeTypes.join(',')} data-max-bytes={proofPolicy.maxBytes} required onChange={e=>setFile(e.target.files?.[0]??null)}/><FieldError name="proof"/></label>
    {file&&<p role={file.size>proofPolicy.maxBytes||!proofPolicy.mimeTypes.includes(file.type)?'alert':'status'}>{file.name} · {(file.size/1024/1024).toFixed(1)} MiB{file.size>proofPolicy.maxBytes?' — 10 MiB 이하 파일로 바꿔 주세요.':!proofPolicy.mimeTypes.includes(file.type)?' — JPEG·PNG·PDF 파일을 선택해 주세요.':''}</p>}
    <small>JPEG·PNG·PDF, 최대 10 MiB. 제출 후 원본은 다시 다운로드할 수 없습니다. 지정 검토자만 심사하며 정해진 기한에 삭제됩니다.</small>
    {preview&&file?.type.startsWith('image/')&&<img src={preview} alt='제출 전 증빙 미리보기' style={{maxWidth:'100%',maxHeight:320,objectFit:'contain'}}/>}
    {preview&&file?.type==='application/pdf'&&<a href={preview} data-proof-preview target='_blank' rel='noopener noreferrer'>제출 전 PDF 미리보기 (새 탭)</a>}
    <button type='submit' disabled={!!file&&(file.size>proofPolicy.maxBytes||!proofPolicy.mimeTypes.includes(file.type))}>인증 신청 제출</button>
  </ResilientForm>;
}
