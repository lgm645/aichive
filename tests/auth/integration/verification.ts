import {freshAdminForm} from '../admin-form-fixture';
import assert from 'node:assert/strict';
import {randomBytes,randomUUID} from 'node:crypto';
import postgres from 'postgres';
import {createClient} from '@supabase/supabase-js';
import {createServerClient} from '@supabase/ssr';
import {localStackEnvironment} from './local-stack';
import {localIntegrationTarget} from './target';
import {requireAccount} from '../../../src/auth/account';
import {applications,beginApplication,cancelApplication,decideApplication,reviewerApplications,revokeVerification,proofPolicy} from '../../../src/auth/verification';
import {maintainVerification} from '../../../src/auth/verification-maintenance';
import {verificationMaintenanceAdapter} from '../../../src/platform/auth/verification-maintenance';

// Explicit command opts into only the repository-generated guarded local stack.
// All fixtures are synthetic. No credentials/URLs/raw provider diagnostics logged.
async function run(){
  const env=localStackEnvironment(),target=localIntegrationTarget(env),sql=postgres(target.database,{max:4,connect_timeout:5});
  const admin=createClient(target.url,target.secret,{auth:{persistSession:false,autoRefreshToken:false}});
  const ids:string[]=[],accounts:string[]=[],objects=new Set<string>(),tag=randomBytes(5).toString('hex'),password=randomBytes(24).toString('base64url');
  const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jV1EAAAAASUVORK5CYII=','base64');
  let checks=0;const pass=(name:string)=>{checks++;console.log('PASS actual verification: '+name);};
  const browser=()=>{
    const jar=new Map<string,string>();
    const sdk=createServerClient(target.url,target.key,{cookies:{getAll:()=>[...jar].map(([name,value])=>({name,value})),setAll:values=>{for(const v of values) if(v.options.maxAge===0) jar.delete(v.name);else jar.set(v.name,v.value);}}});
    const request=async(path:string,body?:URLSearchParams|FormData,origin=target.origin)=>{
      const r=await fetch(new URL(path,target.origin),{redirect:'manual',method:body?'POST':'GET',signal:AbortSignal.timeout(20000),
        headers:{Cookie:[...jar].map(([k,v])=>`${k}=${encodeURIComponent(v)}`).join('; '),...(body?{Origin:origin}: {})},body});
      for(const raw of r.headers.getSetCookie()){const pair=raw.split(';',1)[0],at=pair.indexOf('='),name=pair.slice(0,at),value=decodeURIComponent(pair.slice(at+1));if(!value||/max-age=0(?:;|$)/i.test(raw)) jar.delete(name);else jar.set(name,value);}
      assert.match(r.headers.get('cache-control')??'',/private/);assert.match(r.headers.get('cache-control')??'',/no-store/);return r;
    };return {jar,sdk,request};
  };
  const u=browser(),v=browser(),c=browser(),r=browser(),r2=browser(),ordinary=browser(),guest=browser();
  const users=[u,v,c,r,r2,ordinary];
  const worker=verificationMaintenanceAdapter(env);
  async function upload(b:ReturnType<typeof browser>){
    const form=new FormData();form.set('operation','submit');form.set('eligibility','incoming_student');form.set('proof',new File([png],'synthetic.png',{type:'image/png'}));
    const result=await b.request('/account/verification/actions',form);assert.match(result.headers.get('location')??'',/message=submitted/);
    const app=(await applications(b.sdk)).find(a=>a.state==='pending')!;assert.ok(app?.proof_uploaded);
    const p=(await sql`select * from auth_private.verification_proofs where application_id=${app.application_id}`)[0];objects.add(p.object_name);return {...app,object_name:p.object_name,proof_id:p.proof_id};
  }
  try{
    for(const [i,b] of users.entries()){
      const email=`issue11-${tag}-${i}@example.invalid`,created=await admin.auth.admin.createUser({email,password,email_confirm:true});assert.ok(created.data.user&&!created.error);ids.push(created.data.user.id);
      const login=await b.request('/auth/actions',new URLSearchParams({operation:'login',email,password}));assert.equal(login.status,303);
      const account=await requireAccount(b.sdk);accounts.push(account.account_id);
      const profile=await b.sdk.rpc('set_my_nickname',{p_nickname:`v${i}_${tag}`});assert.equal(profile.error,null);
    }
    await sql`insert into auth_private.account_capabilities values(${accounts[3]},'verification_reviewer'),(${accounts[4]},'verification_reviewer'),(${accounts[5]},'admin')`;
    assert.equal((await ordinary.sdk.rpc('has_verification_reviewer')).data,false);
    await ordinary.sdk.auth.updateUser({data:{capability:'verification_reviewer',member_verification:'verified',account_id:accounts[3]}});
    assert.equal((await ordinary.sdk.rpc('has_verification_reviewer')).data,false);
    const a=await upload(u);assert.match(a.object_name,/^[0-9a-f-]{36}$/);pass('actual Auth/Next multipart user-JWT upload, metadata finalize and private status');
    await assert.rejects(beginApplication(u.sdk,'incoming_student','image/png',png.length));
    await assert.rejects(cancelApplication(v.sdk,a.application_id));
    const forged=await u.request('/account/verification/actions',new URLSearchParams({operation:'cancel',application_id:a.application_id,account_id:accounts[1]}));assert.match(forged.headers.get('location')??'',/invalid_input/);
    const cross=await u.request('/account/verification/actions',new URLSearchParams({operation:'cancel',application_id:a.application_id}),'http://example.invalid');assert.match(cross.headers.get('location')??'',/forbidden/);
    pass('one pending constraint, wrong account, forged fields and cross-origin server denial');

    for(const b of [u,v,ordinary,r,guest])assert.ok((await b.sdk.storage.from(proofPolicy.bucket).download(a.object_name)).error);
    assert.ok((await v.sdk.storage.from(proofPolicy.bucket).upload(a.object_name,png,{contentType:'image/png',upsert:true})).error);
    await v.sdk.storage.from(proofPolicy.bucket).remove([a.object_name]);assert.equal((await admin.storage.from(proofPolicy.bucket).download(a.object_name)).error,null);
    const publicUrl=admin.storage.from(proofPolicy.bucket).getPublicUrl(a.object_name).data.publicUrl;assert.notEqual((await fetch(publicUrl)).status,200);
    assert.ok((await r.sdk.storage.from(proofPolicy.bucket).createSignedUrl(a.object_name,86400)).error);
    const bslot=await beginApplication(v.sdk,'current_student','image/png',png.length);objects.add(bslot.object_name);
    assert.ok((await u.sdk.storage.from(proofPolicy.bucket).upload(bslot.object_name,png,{contentType:'image/png'})).error);await cancelApplication(v.sdk,bslot.application_id);
    pass('actual Storage applicant/cross-user/anonymous/admin/direct reviewer SELECT-sign-overwrite-delete/public bypass denied');
    const large=await beginApplication(ordinary.sdk,'current_student','image/png',proofPolicy.maxBytes);objects.add(large.object_name);
    assert.ok((await ordinary.sdk.storage.from(proofPolicy.bucket).upload(large.object_name,Buffer.alloc(proofPolicy.maxBytes+1),{contentType:'image/png'})).error);
    await cancelApplication(ordinary.sdk,large.application_id);
    assert.ok((await ordinary.sdk.rpc('create_my_verification',{p_eligibility:'current_student',p_mime_type:'image/svg+xml',p_byte_size:8})).error);
    pass('actual bucket size ceiling and DB unsafe MIME allowlist reject direct bypass');

    for(const b of [ordinary,u,guest])assert.equal((await b.request('/account/verification/proof/'+a.application_id)).status,403);
    await assert.rejects(reviewerApplications(ordinary.sdk));await assert.rejects(decideApplication(ordinary.sdk,a.application_id,'approved','eligible',26,await freshAdminForm(ordinary.sdk,'decide_verification',{p_application_id:a.application_id})));
    const queue=await (await r.request('/account/verification/reviewer')).text();assert.match(queue,new RegExp(`v0_${tag}`));
    const detail=await (await r.request('/account/verification/reviewer/'+a.application_id)).text();assert.match(detail,/sandbox=""/);assert.doesNotMatch(detail,/allow-scripts|token=|storage\/v1\/object\/sign|service_role/);
    const own=await (await u.request('/account/verification')).text();assert.doesNotMatch(own,new RegExp(a.object_name));
    const access=await r.request('/account/verification/proof/'+a.application_id);assert.equal(access.status,302);const signed=access.headers.get('location')!;
    const viewed=await fetch(signed);assert.equal(viewed.status,200);assert.deepEqual(Buffer.from(await viewed.arrayBuffer()),png);const issuedAt=Date.now();
    const token=new URL(signed).searchParams.get('token')!;const claims=JSON.parse(Buffer.from(token.split('.')[1],'base64url').toString());assert.ok(claims.exp-claims.iat<=proofPolicy.signedSeconds);
    pass('reviewer-only SSR/sandbox and server signed proof allowed for <=60 seconds; no applicant/DTO URL/path leak');

    for(const role of ['anon','authenticated'])for(const table of ['verification_applications','verification_proofs','verification_events'])
      await assert.rejects(sql.begin(async tx=>{await tx.unsafe(`set local role ${role}`);await tx`select set_config('request.jwt.claim.sub',${ids[0]},true)`;await tx.unsafe(`select * from auth_private.${table}`);}),e=>!!e&&typeof e==='object'&&'code'in e&&e.code==='42501');
    assert.ok((await u.sdk.rpc('claim_verification_proof_cleanups')).error);
    assert.ok((await u.sdk.rpc('create_my_verification',{p_eligibility:'current_student',p_mime_type:'image/png',p_byte_size:8,p_account_id:accounts[1]})).error);
    pass('actual PostgreSQL RLS/grants and forged direct PostgREST RPC arguments denied');

    const race=await Promise.allSettled([decideApplication(r.sdk,a.application_id,'approved','eligible',26,await freshAdminForm(r.sdk,'decide_verification',{p_application_id:a.application_id})),decideApplication(r2.sdk,a.application_id,'rejected','insufficient_evidence',null,await freshAdminForm(r2.sdk,'decide_verification',{p_application_id:a.application_id}))]);
    assert.equal(race.filter(x=>x.status==='fulfilled').length,1);assert.equal(race.filter(x=>x.status==='rejected').length,1);
    const decided=(await sql`select * from auth_private.verification_applications where application_id=${a.application_id}`)[0];
    assert.equal((await sql`select * from auth_private.verification_events where application_id=${a.application_id} and transition in ('approved','rejected')`).length,1);
    const deadline=(await sql`select delete_by from auth_private.verification_proofs where application_id=${a.application_id}`)[0].delete_by;
    assert.equal(new Date(deadline).getTime()-new Date(decided.state==='approved'?decided.decided_at:decided.notice_at).getTime(),7*86400000);
    pass('actual independent concurrent approve/reject: exactly one decision/event and seven-day deadline');

    // Exercise both terminal outcomes through actual Next decision forms.
    const cc=await upload(c);
    const rejected=await r.request('/account/verification/actions',new URLSearchParams({...await freshAdminForm(r.sdk,'decide_verification',{p_application_id:cc.application_id}),operation:'reject',application_id:cc.application_id,reason:'insufficient_evidence'}));assert.match(rejected.headers.get('location')??'',/decided/);
    assert.equal((await requireAccount(c.sdk)).member_verification,'unverified');const cc2=await upload(c);
    const approved=await r.request('/account/verification/actions',new URLSearchParams({...await freshAdminForm(r.sdk,'decide_verification',{p_application_id:cc2.application_id}),operation:'approve',application_id:cc2.application_id,cohort:'26'}));assert.match(approved.headers.get('location')??'',/decided/);
    assert.equal((await requireAccount(c.sdk)).member_verification,'verified');
    await sql`update auth_private.operational_restrictions set restricted=true where account_id=${accounts[2]}`;
    await revokeVerification(r.sdk,cc2.application_id,'wrong_approval',await freshAdminForm(r.sdk,'revoke_verification',{p_application_id:cc2.application_id}));assert.equal((await requireAccount(c.sdk)).member_verification,'revoked');
    await assert.rejects(beginApplication(c.sdk,'incoming_student','image/png',png.length));
    assert.equal((await sql`select restricted from auth_private.operational_restrictions where account_id=${accounts[2]}`)[0].restricted,true);
    assert.equal((await sql`select lifecycle from auth_private.accounts where account_id=${accounts[2]}`)[0].lifecycle,'active');
    pass('actual Next reject/notice/reapply/approve plus revoke and independent restrictions/lifecycle');

    const cancel=await upload(v);await cancelApplication(v.sdk,cancel.application_id);
    const failed=await maintainVerification({...worker,remove:async()=>{throw Error('synthetic transient failure before actual provider call');}});assert.ok(failed.retry>=1);
    await sql`update auth_private.verification_proofs set next_attempt_at=clock_timestamp()-interval '1 second' where application_id=${cancel.application_id}`;
    const cleaned=await maintainVerification(worker);assert.ok(cleaned.completed>=1);
    assert.ok((await admin.storage.from(proofPolicy.bucket).download(cancel.object_name)).error);
    assert.equal((await sql`select cleanup_state from auth_private.verification_proofs where application_id=${cancel.application_id}`)[0].cleanup_state,'completed');
    assert.equal((await admin.storage.from(proofPolicy.bucket).remove([cancel.object_name])).error,null);pass('actual Storage deletion, injected transient retry, completed metadata and already-absent idempotent removal');

    const agedId=randomUUID(),agedObject=randomUUID();objects.add(agedObject);
    await sql`insert into auth_private.verification_applications(application_id,account_id,eligibility,submitted_at,expires_at) values(${agedId},${accounts[1]},'current_student',now()-interval '31 days',now()-interval '1 day')`;
    await sql`insert into auth_private.verification_proofs(application_id,object_name,mime_type,byte_size,uploaded_at,delete_by) select application_id,${agedObject},'image/png',${png.length},submitted_at,expires_at from auth_private.verification_applications where application_id=${agedId}`;
    assert.equal((await admin.storage.from(proofPolicy.bucket).upload(agedObject,png,{contentType:'image/png',cacheControl:'0'})).error,null);
    const expired=await maintainVerification(worker);assert.ok(expired.expired>=1);assert.ok((await admin.storage.from(proofPolicy.bucket).download(agedObject)).error);
    assert.equal((await sql`select state from auth_private.verification_applications where application_id=${agedId}`)[0].state,'expired');
    const pending=await upload(v),stale=browser();for(const [k,value]of v.jar)stale.jar.set(k,value);
    await v.request('/auth/actions',new URLSearchParams({operation:'withdraw',confirm:'withdraw'}));
    await assert.rejects(decideApplication(r.sdk,pending.application_id,'approved','eligible',26,await freshAdminForm(r.sdk,'decide_verification',{p_application_id:pending.application_id})));
    await assert.rejects(applications(stale.sdk));await maintainVerification(worker);assert.ok((await admin.storage.from(proofPolicy.bucket).download(pending.object_name)).error);
    pass('actual scheduled expiry/deletion/reapplication and pending withdrawal stale-JWT review/access denial');

    await u.request('/auth/actions',new URLSearchParams({operation:'withdraw',confirm:'withdraw'}));
    assert.equal(new Date((await sql`select delete_by from auth_private.verification_proofs where application_id=${a.application_id}`)[0].delete_by).getTime(),new Date(deadline).getTime());
    assert.equal((await admin.storage.from(proofPolicy.bucket).download(a.object_name)).error,null);
    await sql`update auth_private.accounts set withdrawn_at=now()-interval '91 days' where account_id=${accounts[0]}`;
    await worker.purge();assert.equal((await sql`select * from auth_private.verification_applications where account_id=${accounts[0]}`).length,0);
    assert.equal((await sql`select application_id from auth_private.verification_proofs where proof_id=${a.proof_id}`)[0].application_id,null);
    await r.request('/auth/actions',new URLSearchParams({operation:'withdraw',confirm:'withdraw'}));await sql`update auth_private.accounts set withdrawn_at=now()-interval '91 days' where account_id=${accounts[3]}`;await worker.purge();
    assert.equal((await sql`select reviewer_account_id from auth_private.verification_applications where application_id=${cc2.application_id}`)[0].reviewer_account_id,null);
    assert.equal((await sql`select * from auth_private.archive_identity where account_id=any(${accounts}::uuid[])`).length,accounts.length);
    pass('actual decided withdrawal keeps deadline, 90-day applicant/reviewer unlinking preserves deletion jobs and archive identity');

    // Real independent claims and SKIP LOCKED on generated metadata only. Absent
    // objects are deliberately part of the idempotent deletion contract.
    const jobs=await sql`insert into auth_private.verification_applications(account_id,eligibility,state) select ${accounts[5]},'current_student','expired' from generate_series(1,205) returning application_id`;
    const jobIds=jobs.map(x=>x.application_id);
    await sql`insert into auth_private.verification_proofs(application_id,mime_type,byte_size,delete_by) select application_id,'image/png',8,clock_timestamp()-interval '1 second' from auth_private.verification_applications where application_id=any(${jobIds}::uuid[])`;
    const batches=await Promise.all([worker.claim(),worker.claim()]);assert.deepEqual(batches.map(x=>x.length),[100,100]);
    assert.equal(new Set(batches.flat().map(x=>x.proof_id)).size,200);assert.equal((await worker.claim()).length,5);
    const old=batches[0][0];
    await sql`update auth_private.verification_proofs set lease_expires_at=clock_timestamp()-interval '1 second' where application_id=any(${jobIds}::uuid[])`;
    const newer=(await worker.claim()).find(x=>x.proof_id===old.proof_id)!;assert.ok(newer);assert.equal(await worker.finish(old,true),false);assert.equal(await worker.finish(newer,false),true);
    await sql`update auth_private.verification_proofs set lease_expires_at=clock_timestamp()-interval '1 second',next_attempt_at=clock_timestamp()-interval '1 second' where application_id=any(${jobIds}::uuid[]) and cleanup_state<>'completed'`;
    let locked!:()=>void,release!:()=>void;const ready=new Promise<void>(resolve=>{locked=resolve;}),unlock=new Promise<void>(resolve=>{release=resolve;});
    const held=batches[1][0].proof_id;
    const locker=sql.begin(async tx=>{await tx`select proof_id from auth_private.verification_proofs where proof_id=${held} for update`;locked();await unlock;});
    await ready;try{const claimed=await Promise.race([worker.claim(),new Promise<never>((_,reject)=>setTimeout(()=>reject(Error('claim lock timeout')),2000))]);assert.equal(claimed.some(x=>x.proof_id===held),false);}finally{release();await locker;}
    pass('actual independent proof claims disjoint, crash lease/token recovery and SKIP LOCKED nonblocking fairness');

    const remaining=proofPolicy.signedSeconds*1000+1500-(Date.now()-issuedAt);
    if(remaining>0){console.log('Waiting only for actual previously issued signed-access expiry; token suppressed');await new Promise(resolve=>setTimeout(resolve,remaining));}
    assert.notEqual((await fetch(signed,{headers:{'Cache-Control':'no-cache'}})).status,200);pass('actual elapsed app-issued 60-second signed access expired');
    console.log(JSON.stringify({result:'PASS actual local Member Verification',checks}));
  }finally{
    const rows=accounts.length?await sql`select object_name from auth_private.verification_proofs p join auth_private.verification_applications a using(application_id) where a.account_id=any(${accounts}::uuid[])`:[];
    for(const row of rows)objects.add(row.object_name);
    if(objects.size)await admin.storage.from(proofPolicy.bucket).remove([...objects]);
    await sql.begin(async tx=>{
      await tx`delete from auth_private.verification_events where subject_account_id=any(${accounts}::uuid[]) or actor_account_id=any(${accounts}::uuid[])`;
      await tx`delete from auth_private.verification_proofs where object_name=any(${[...objects]}::text[])`;
      await tx`delete from auth_private.verification_applications where account_id=any(${accounts}::uuid[])`;
      for(const table of ['password_recoveries','cleanup_jobs','nickname_claims','account_profiles','archive_identity','account_capabilities','operational_restrictions','member_verifications'])await tx.unsafe(`delete from ${table==='account_profiles'?'public':'auth_private'}.${table} where account_id=any($1::uuid[])`,[accounts]);
      await tx`delete from auth_private.accounts where account_id=any(${accounts}::uuid[])`;
    });
    for(const id of ids)await admin.auth.admin.deleteUser(id);await sql.end();
  }
}
run().catch((e:{name?:string;code?:string;stack?:string})=>{console.error(JSON.stringify({result:'FAIL actual local Member Verification',errorClass:e.name,code:e.code,source:e.stack?.match(/verification\.ts:\d+:\d+/)?.[0],sensitiveDetailsSuppressed:true}));process.exitCode=1;});
