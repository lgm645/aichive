import Link from 'next/link';
import {AdminFields} from '../../../../admin-fields';
import {pageAuth} from '../../../../auth/context';
import {reviewerApplications,reviewerProofType} from '../../../../../auth/verification';
import {AuthFrame} from '../../../../(auth)/form';
import {stateLabel} from '../../labels';
export const dynamic='force-dynamic';
const reviewCohorts = Array.from({ length: 80 }, (_, index) => index + 20);

export default async function Detail({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{message?:string}>}){
  const query=await searchParams;
  try{const {id}=await params,client=await pageAuth(),[a]=await reviewerApplications(client,id);if(!a) throw Error('unavailable');
    const proofType=a.state==='pending'&&a.proof_uploaded?await reviewerProofType(client,id):null;
    return <AuthFrame title='인증 신청 심사' message={query.message} signedIn wide><p>{a.nickname??'프로필 미설정'} · {a.eligibility==='incoming_student'?'입학·등록 확인 대상':'현재 재학생'} · 신청 {stateLabel[a.state]} · 현재 회원 {stateLabel[a.member_verification]}</p>
      {a.state==='pending'&&a.proof_uploaded&&<><p>증빙 열람이 만료되면 새 탭에서 다시 여세요. 증빙을 저장하거나 공유하지 마세요.</p>
        <a href={`/account/verification/proof/${a.application_id}`} data-proof-pdf={proofType==='application/pdf'||undefined} target='_blank' rel='noopener noreferrer'>
          {proofType==='application/pdf'?'PDF 증빙 새 탭에서 열기':'이미지 증빙 새 탭에서 열기'}
        </a>
        {proofType!=='application/pdf'&&<iframe src={`/account/verification/proof/${a.application_id}`} title='임시 인증 증빙' sandbox='' referrerPolicy='no-referrer' style={{width:'100%',height:480}}/>}
        <form action='/account/verification/actions' method='post'>
          <AdminFields context={a.management}/>
          <input type='hidden' name='operation' value='approve'/>
          <input type='hidden' name='application_id' value={id}/>
          <label>확인한 학번대
            <select name='cohort' defaultValue='' required>
              <option value='' disabled>학번대 선택</option>
              {reviewCohorts.map(cohort => <option key={cohort} value={cohort}>{cohort}학번</option>)}
            </select>
          </label>
          <button type='submit'>자격 확인 후 승인</button>
        </form>
        <form action='/account/verification/actions' method='post'><AdminFields context={a.management}/><input type='hidden' name='operation' value='reject'/><input type='hidden' name='application_id' value={id}/><label>거절 사유<select name='reason'><option value='insufficient_evidence'>증빙 보완 필요</option><option value='ineligible'>인증 대상 기준 미충족</option></select></label><button type='submit' data-variant='secondary'>거절 결과 통보</button></form></>}
      {a.state==='approved'&&a.member_verification==='verified'&&<form action='/account/verification/actions' method='post'><AdminFields context={a.management}/><input type='hidden' name='operation' value='revoke'/><input type='hidden' name='application_id' value={id}/><label>인증 취소 사유<select name='reason'><option value='wrong_approval'>잘못된 승인 확인</option><option value='fraud'>허위 인증 확인</option></select></label><button type='submit'>기존 회원 인증 취소</button></form>}
      <Link href='/account/verification/reviewer'>심사 대기열</Link>
    </AuthFrame>;
  }catch{return <AuthFrame title='인증 신청 심사'><p>심사 권한 또는 신청 상태를 확인할 수 없습니다.</p></AuthFrame>;}
}
