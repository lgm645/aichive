export interface ProofCleanup { proof_id:string; object_name:string; claim_token:string; }
export interface VerificationMaintenancePort {
  expire():Promise<number>;
  claim():Promise<ProofCleanup[]>;
  remove(objectName:string):Promise<void>;
  finish(job:ProofCleanup,success:boolean):Promise<boolean>;
  purge():Promise<number>;
}
// No caller-supplied jobs/attribution or HTTP endpoint. Crash recovery uses the
// durable DB lease; acknowledgements are fenced by each new claim token.
export async function maintainVerification(port:VerificationMaintenancePort) {
  const expired=await port.expire(),jobs=await port.claim();
  let completed=0,retry=0,stale=0;
  for(const job of jobs){
    let success=true;try{await port.remove(job.object_name);}catch{success=false;}
    if(!await port.finish(job,success)){stale++;continue;}
    if(success) completed++;else retry++;
  }
  const purged=await port.purge();
  return {expired,claimed:jobs.length,completed,retry,stale,purged};
}
