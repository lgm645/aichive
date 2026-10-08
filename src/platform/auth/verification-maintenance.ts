import 'server-only';
import {createClient} from '@supabase/supabase-js';
import {authConfig,AuthConfigurationError} from './config';
import {proofPolicy} from './verification-config';

export function verificationMaintenanceAdapter(env:Record<string,string|undefined>){
  const config=authConfig(env),secret=env.SUPABASE_SECRET_KEY;
  if(!secret||secret.startsWith('replace-')) throw new AuthConfigurationError();
  const admin=createClient(config.url,secret,{auth:{persistSession:false,autoRefreshToken:false}});
  async function rpc(name:string,args?:Record<string,unknown>){
    const {data,error}=await admin.rpc(name,args);if(error) throw new AuthConfigurationError();return data;
  }
  return {
    async expire(){return Number(await rpc('expire_verification_applications'));},
    async claim(){const rows=await rpc('claim_verification_proof_cleanups');if(!Array.isArray(rows)) throw new AuthConfigurationError();
      return rows as Array<{proof_id:string;object_name:string;claim_token:string}>;},
    async remove(objectName:string){
      const {error}=await admin.storage.from(proofPolicy.bucket).remove([objectName]);
      // Supabase bulk remove treats already absent objects as success. Other
      // provider errors must retry; never infer absence from a timeout.
      if(error) throw new AuthConfigurationError();
    },
    async finish(job:{proof_id:string;claim_token:string},success:boolean){return await rpc('finish_verification_proof_cleanup',
      {p_proof_id:job.proof_id,p_claim_token:job.claim_token,p_success:success})===true;},
    async purge(){return Number(await rpc('purge_withdrawn_verification_history'));},
  };
}
