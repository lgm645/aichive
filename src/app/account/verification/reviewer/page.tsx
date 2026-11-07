import Link from 'next/link';
import {pageAuth} from '../../../auth/context';
import {reviewerApplications} from '../../../../auth/verification';
import {AuthFrame,type Search} from '../../../(auth)/form';
import {messages} from '../labels';
import {ReviewBreadcrumbs} from './review-breadcrumbs';
export const dynamic='force-dynamic';
export default async function Queue({searchParams}:{searchParams:Search}){
  const {message}=await searchParams;
  try{const rows=await reviewerApplications(await pageAuth());return <AuthFrame title='회원 인증 심사' beforeTitle={<ReviewBreadcrumbs/>} signedIn wide>
    {typeof message==='string'&&messages[message]&&<p role='status'>{messages[message]}</p>}
    <p>제출을 마치고 심사를 기다리는 신청입니다. 신입생에게 학생증을 필수로 요구하지 마세요.</p>
    <ul>{rows.map(a=><li key={a.application_id}><Link href={`/account/verification/reviewer/${a.application_id}`}>{a.nickname??'프로필 미설정'} · {a.eligibility==='incoming_student'?'신입생':'재학생'} · {new Date(a.submitted_at).toLocaleDateString('ko-KR',{timeZone:'Asia/Seoul'})}</Link></li>)}</ul>
    {!rows.length&&<p>심사 대기 중인 신청이 없습니다.</p>}<Link href='/account/verification'>내 인증 상태</Link>
  </AuthFrame>;}catch{return <AuthFrame title='회원 인증 심사'><p>지정된 인증 검토 권한이 필요합니다.</p></AuthFrame>;}
}

export const metadata = { title: "회원 인증 심사 대기열 · AICHIVE" };
