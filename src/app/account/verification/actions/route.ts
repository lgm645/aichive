import {NextRequest,NextResponse} from 'next/server';
import {formResponse} from '../../../form-response';
import {routeAuth} from '../../../auth/context';
import {returnPath,sameOriginMutation} from '../../../../auth/validation';
import {requireAccount} from '../../../../auth/account';
import {AuthError} from '../../../../auth/public';
import {resourceAdminFields} from '../../../../auth/admin-freshness';
import {verificationForm,validProofHeader} from '../../../../auth/verification-request';
import {beginApplication,cancelApplication,finishUpload,decideApplication,revokeVerification,proofPolicy,applicationId} from '../../../../auth/verification';

export async function POST(request:NextRequest){
  const response=new NextResponse(null,{status:303});response.headers.set('Cache-Control','private, no-store, max-age=0');
  let destination='/account/verification',origin=request.nextUrl.origin;
  try{
    const {config,client}=routeAuth(request,response);origin=config.origin;
    sameOriginMutation(request.headers.get('origin'),origin);await requireAccount(client);
    const {form,operation}=await verificationForm(request);
    if(operation==='submit'){
      const file=form.get('proof');
      if(!(file instanceof File)||file.size<1||file.size>proofPolicy.maxBytes||!proofPolicy.mimeTypes.includes(file.type)) throw new AuthError('invalid_input');
      const bytes=new Uint8Array(await file.arrayBuffer());
      if(!validProofHeader(bytes,file.type)) throw new AuthError('invalid_input');
      const slot=await beginApplication(client,form.get('eligibility'),file.type,file.size);
      try{
        const {error}=await client.storage.from(proofPolicy.bucket).upload(slot.object_name,bytes,{contentType:file.type,cacheControl:'0',upsert:false});
        if(error) throw new AuthError('unavailable');await finishUpload(client,slot.application_id);
      }catch(error){await cancelApplication(client,slot.application_id).catch(()=>undefined);throw error;}
      destination+='?message=submitted';
    }else if(operation==='cancel'){
      await cancelApplication(client,form.get('application_id'));destination+='?message=cancelled';
    }else{
      const id=applicationId(form.get('application_id')),expected=Object.fromEntries(resourceAdminFields.map(key=>[key,form.get(key)]));
      destination=`/account/verification/reviewer/${id}`;
      if(operation==='revoke') await revokeVerification(client,id,form.get('reason'),expected);
      else await decideApplication(client,id,operation==='approve'?'approved':'rejected',operation==='approve'?'eligible':form.get('reason'),form.get('cohort'),expected);
      destination+='?message=decided';
    }
  }catch(error){destination+='?message='+(error instanceof AuthError?error.code:'unavailable');}
  const target=new URL(destination,origin);
  if(target.pathname==='/account/verification'&&request.nextUrl.searchParams.has('next'))target.searchParams.set('next',returnPath(request.nextUrl.searchParams.get('next')));
  response.headers.set('Location',target.href);return formResponse(request,response);
}
