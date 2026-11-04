import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { authConfig,AuthConfigurationError } from './config';
import { proofPolicy } from './verification-config';

export function proofSigner(env:Record<string,string|undefined>) {
  const config=authConfig(env),secret=env.AICHIVE_VERIFICATION_STORAGE_SECRET ?? env.SUPABASE_SECRET_KEY;
  if(!secret||secret.startsWith('replace-')) throw new AuthConfigurationError();
  const admin=createClient(config.url,secret,{auth:{persistSession:false,autoRefreshToken:false}});
  return async (objectName:string)=>{
    const {data,error}=await admin.storage.from(proofPolicy.bucket).createSignedUrl(objectName,proofPolicy.signedSeconds);
    if(error||!data?.signedUrl) throw new AuthConfigurationError(); return data.signedUrl;
  };
}
