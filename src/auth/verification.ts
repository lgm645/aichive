import type { SupabaseClient } from '@supabase/supabase-js';
import { requireAccount } from './account';
import { AuthError } from './public';
import { resourceAdminContext, resourceAdminMutationArgs, type AdminFormInput, type ResourceAdminContext } from './admin-freshness';
import { proofPolicy } from '../platform/auth/verification-config';
export { proofPolicy } from '../platform/auth/verification-config';

export type ApplicationState='pending'|'approved'|'rejected'|'expired'|'applicant-cancelled';
export interface ApplicationDTO { application_id:string; eligibility:'current_student'|'incoming_student'; state:ApplicationState;
  submitted_at:string; expires_at:string; decided_at:string|null; reason:string|null; proof_uploaded:boolean; }
const states=['pending','approved','rejected','expired','applicant-cancelled'];
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function applicationId(value:unknown):string {
  if(typeof value!=='string'||!uuid.test(value)) throw new AuthError('invalid_input'); return value;
}
export function applicantDTO(value:unknown):ApplicationDTO {
  if(!value||typeof value!=='object') throw new AuthError('unavailable');
  const r=value as Record<string,unknown>;
  if(!uuid.test(String(r.application_id))||!states.includes(String(r.state))||!['current_student','incoming_student'].includes(String(r.eligibility))
    ||typeof r.proof_uploaded!=='boolean'||typeof r.submitted_at!=='string'||typeof r.expires_at!=='string'
    ||!(r.decided_at===null||typeof r.decided_at==='string')||!(r.reason===null||typeof r.reason==='string')) throw new AuthError('unavailable');
  return {application_id:r.application_id as string,eligibility:r.eligibility as ApplicationDTO['eligibility'],state:r.state as ApplicationState,
    submitted_at:r.submitted_at,expires_at:r.expires_at,decided_at:r.decided_at,reason:r.reason,proof_uploaded:r.proof_uploaded};
}
export async function verificationRPC(client:Pick<SupabaseClient,'rpc'>,name:string,args?:Record<string,unknown>) {
  const {data,error}=await client.rpc(name,args);
  if(error) throw new AuthError(error.code==='42501'?'forbidden':error.code==='40001'?'stale_admin_form':error.code==='23505'?'invalid_input':'unavailable');
  return data as unknown;
}
export async function applications(client:SupabaseClient) {
  await requireAccount(client); const rows=await verificationRPC(client,'my_verification_applications');
  if(!Array.isArray(rows)) throw new AuthError('unavailable'); return rows.map(applicantDTO);
}
export async function beginApplication(client:SupabaseClient,eligibility:unknown,mimeType:unknown,byteSize:unknown) {
  const account=await requireAccount(client);
  if(account.member_verification!=='unverified') throw new AuthError('forbidden');
  if(!['current_student','incoming_student'].includes(String(eligibility))||!proofPolicy.mimeTypes.includes(String(mimeType))
    ||typeof byteSize!=='number'||!Number.isInteger(byteSize)||byteSize<1||byteSize>proofPolicy.maxBytes) throw new AuthError('invalid_input');
  const data=await verificationRPC(client,'create_my_verification',{p_eligibility:eligibility,p_mime_type:mimeType,p_byte_size:byteSize}) as Record<string,unknown>;
  if(!data||!uuid.test(String(data.application_id))||!uuid.test(String(data.object_name))) throw new AuthError('unavailable');
  return {application_id:applicationId(data.application_id),object_name:applicationId(data.object_name)};
}
export async function cancelApplication(client:SupabaseClient,id:unknown) {
  await requireAccount(client); await verificationRPC(client,'cancel_my_verification',{p_application_id:applicationId(id)});
}
export async function finishUpload(client:SupabaseClient,id:unknown) {
  await requireAccount(client); await verificationRPC(client,'finalize_my_verification',{p_application_id:applicationId(id)});
}
async function authorizedProof(client:SupabaseClient,id:unknown) {
  await requireAccount(client);
  const data=await verificationRPC(client,'authorize_verification_proof',{p_application_id:applicationId(id)}) as Record<string,unknown>;
  if(!data||!uuid.test(String(data.object_name))||!proofPolicy.mimeTypes.includes(String(data.mime_type))) throw new AuthError('unavailable');
  return {object_name:data.object_name as string,mime_type:data.mime_type as string};
}
// Detail rendering needs only the trusted MIME, never a path or a signed URL.
// Use the same existing capability/application gate as actual proof access.
export async function reviewerProofType(client:SupabaseClient,id:unknown) {
  return (await authorizedProof(client,id)).mime_type;
}
export async function reviewerProof(client:SupabaseClient,id:unknown,sign:(objectName:string)=>Promise<string>) {
  const data=await authorizedProof(client,id),signed_url=await sign(data.object_name);
  return {signed_url,mime_type:data.mime_type,expires_in:proofPolicy.signedSeconds};
}
export interface ReviewerDTO extends ApplicationDTO { nickname:string|null; member_verification:'unverified'|'verified'|'revoked'; management:ResourceAdminContext; }
export async function requireReviewer(client:SupabaseClient) {
  await requireAccount(client);
  if(await verificationRPC(client,'has_verification_reviewer')!==true) throw new AuthError('forbidden');
}
export async function reviewerApplications(client:SupabaseClient,id?:unknown):Promise<ReviewerDTO[]> {
  await requireReviewer(client);
  const rows=await verificationRPC(client,'reviewer_verifications',{p_application_id:id===undefined?null:applicationId(id)});
  if(!Array.isArray(rows)) throw new AuthError('unavailable');
  return rows.map(row=>{
    const r=row as Record<string,unknown>,dto=applicantDTO(row);
    if(!(r.nickname===null||typeof r.nickname==='string')||!['unverified','verified','revoked'].includes(String(r.member_verification))) throw new AuthError('unavailable');
    return {...dto,nickname:r.nickname,member_verification:r.member_verification as ReviewerDTO['member_verification'],management:resourceAdminContext(r.management,()=>new AuthError('unavailable'))};
  });
}
export async function decideApplication(client:SupabaseClient,id:unknown,decision:unknown,reason:unknown,cohort:unknown,expected:AdminFormInput) {
  await requireReviewer(client);
  if(!['approved','rejected'].includes(String(decision))) throw new AuthError('invalid_input');
  const value=decision==='approved'?Number(cohort):null;
  if(decision==='approved'&&(!Number.isInteger(value)||value===null||value<=0)) throw new AuthError('invalid_input');
  await verificationRPC(client,'decide_verification',{p_application_id:applicationId(id),p_decision:decision,p_reason:reason,p_cohort:value,...resourceAdminMutationArgs(expected,()=>new AuthError('stale_admin_form'))});
}
export async function revokeVerification(client:SupabaseClient,id:unknown,reason:unknown,expected:AdminFormInput){
  await requireReviewer(client);
  if(!['fraud','wrong_approval'].includes(String(reason))) throw new AuthError('invalid_input');
  await verificationRPC(client,'revoke_verification',{p_application_id:applicationId(id),p_reason:reason,...resourceAdminMutationArgs(expected,()=>new AuthError('stale_admin_form'))});
}
