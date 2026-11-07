import Link from 'next/link';
import {pageAuth} from '../../../auth/context';
import {reviewerApplications} from '../../../../auth/verification';
import {AuthFrame,type Search} from '../../../(auth)/form';
import {messages} from '../labels';
import {AuthError} from '../../../../auth/public';
import {ReviewBreadcrumbs} from './review-breadcrumbs';
export const dynamic='force-dynamic';
export default async function Queue({searchParams}:{searchParams:Search}){
  const {message}=await searchParams;
  try{const rows=await reviewerApplications(await pageAuth());return <AuthFrame title='회원 인증 심사' beforeTitle={<ReviewBreadcrumbs/>} signedIn wide>
    {typeof message==='string'&&messages[message]&&<p role='status'>{messages[message]}</p>}
    <p>제출을 마치고 심사를 기다리는 신청입니다. 신입생에게 학생증을 필수로 요구하지 마세요.</p>
    <ul>{rows.map(a=><li key={a.application_id}><Link href={`/account/verification/reviewer/${a.application_id}`}>{a.nickname??'프로필 미설정'} · {a.eligibility==='incoming_student'?'신입생':'재학생'} · {new Date(a.submitted_at).toLocaleDateString('ko-KR',{timeZone:'Asia/Seoul'})}</Link></li>)}</ul>
    {!rows.length&&<p>심사 대기 중인 신청이 없습니다.</p>}<Link href='/account/verification'>내 인증 상태</Link>
  </AuthFrame>;}catch(error){const code=error instanceof AuthError?error.code:'unavailable';return <AuthFrame title='회원 인증 심사'><p role='alert'>{code==='forbidden'?'지정된 인증 검토 권한이 필요합니다.':code==='unauthenticated'?'로그인한 뒤 심사 대기열을 다시 열어 주세요.':'심사 대기열을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.'}</p><Link href='/account/verification'>내 인증 상태로 돌아가기</Link></AuthFrame>;}
}

export const metadata = { title: "회원 인증 심사 대기열 · AICHIVE" };
