import {AuthError} from './public';
import {resourceAdminFields} from './admin-freshness';
import {proofPolicy} from '../platform/auth/verification-config';

const fields:Record<string,readonly string[]>={submit:['operation','eligibility','proof'],cancel:['operation','application_id'],
  approve:['operation','application_id','cohort',...resourceAdminFields],reject:['operation','application_id','reason',...resourceAdminFields],revoke:['operation','application_id','reason',...resourceAdminFields]};
export async function verificationForm(request:Request){
  const contentType=request.headers.get('content-type')??'';
  if(!/^multipart\/form-data;|^application\/x-www-form-urlencoded(?:;|$)/i.test(contentType)) throw new AuthError('invalid_input');
  const maximum=contentType.toLowerCase().startsWith('multipart/')?proofPolicy.maxBytes+65536:16384;
  const reader=request.body?.getReader();if(!reader) throw new AuthError('invalid_input');
  const chunks:Uint8Array[]=[];let total=0;
  try{for(;;){const {done,value}=await reader.read();if(done) break;total+=value.byteLength;
    if(total>maximum){await reader.cancel();throw new AuthError('invalid_input');}chunks.push(value);}}
  finally{reader.releaseLock();}
  let form:FormData;
  try{form=await new Request(request.url,{method:'POST',headers:{'content-type':contentType},body:Buffer.concat(chunks)}).formData();}
  catch{throw new AuthError('invalid_input');}
  const op=form.get('operation');if(typeof op!=='string'||!Object.hasOwn(fields,op)) throw new AuthError('invalid_input');
  for(const key of form.keys()) if(!fields[op].includes(key)||form.getAll(key).length!==1) throw new AuthError('invalid_input');
  return {form,operation:op};
}
export function validProofHeader(bytes:Uint8Array,mime:string){
  if(mime==='image/png') return bytes.length>=8&&[137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v);
  if(mime==='image/jpeg') return bytes.length>=3&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
  if(mime==='application/pdf') return bytes.length>=5&&new TextDecoder().decode(bytes.subarray(0,5))==='%PDF-';
  return false;
}
