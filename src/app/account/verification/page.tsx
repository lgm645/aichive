import { ResilientForm } from "../../../ui/resilient-form";
import Link from 'next/link';
import {returnPath} from '../../../auth/validation';
import {pageAuth} from '../../auth/context';
import {requireAccount} from '../../../auth/account';
import {applications,verificationRPC} from '../../../auth/verification';
import {AuthFrame,type Search} from '../../(auth)/form';
import {ProofUpload} from './upload';
import {stateLabel,reasonLabel,messages} from './labels';
export const dynamic='force-dynamic';
export default async function Verification({searchParams}:{searchParams:Search}){
  const {message,next}=await searchParams;
  try{
    const client=await pageAuth(),account=await requireAccount(client),history=await applications(client);
    const pending=history.find(a=>a.state==='pending'),reviewer=await verificationRPC(client,'has_verification_reviewer')===true;
    return <AuthFrame title='회원 인증' signedIn>
      {typeof message==='string'&&messages[message]&&<p role='status'>{messages[message]}</p>}
      <p>현재 회원 인증: <strong>{stateLabel[account.member_verification]}</strong></p>
      <p>이메일 확인과 회원 인증은 별개입니다. 회원 인증은 지정된 사람이 증빙을 검토합니다.</p>
      {account.member_verification==='revoked'&&<p>기존 회원 인증이 취소되었습니다. 현재 다시 인증을 신청할 수 없습니다.</p>}
      {account.member_verification==='verified'&&<p>회원 인증을 완료했습니다.</p>}
      {account.member_verification==='unverified'&&!pending&&<ProofUpload/>}
      {pending&&<><p>신청이 심사 중입니다. 제출 후 30일 동안 처리되지 않으면 만료되며 다시 신청할 수 있습니다.</p>
        {!pending.proof_uploaded&&<p>증빙 제출이 완료되지 않았습니다. 취소한 뒤 새 파일로 신청해 주세요.</p>}
        <ResilientForm action='/account/verification/actions' method='post'><input type='hidden' name='operation' value='cancel'/><input type='hidden' name='application_id' value={pending.application_id}/><button type='submit'>심사 중 신청 취소</button></ResilientForm></>}
      <ul>{history.map(a=><li key={a.application_id}>{stateLabel[a.state]} · {new Date(a.submitted_at).toLocaleDateString('ko-KR',{timeZone:'Asia/Seoul'})}{a.reason&&` · ${reasonLabel[a.reason]??''}`}{a.state==='expired'&&' — 다시 신청할 수 있습니다.'}{a.state==='rejected'&&' — 새 증빙으로 다시 신청할 수 있습니다.'}</li>)}</ul>
      {reviewer&&<Link href='/account/verification/reviewer'>인증 심사 대기열</Link>}<Link href='/account/profile'>내 프로필</Link>{next&&<p><Link href={returnPath(next)}>원래 하던 작업으로 돌아가기</Link></p>}
    </AuthFrame>;
  }catch{return <AuthFrame title='회원 인증'><p>로그인과 계정 상태를 확인해 주세요.</p><Link href='/login?next=%2Faccount%2Fprofile'>로그인</Link></AuthFrame>;}
}

export const metadata = { title: "회원 인증 · AICHIVE" };
