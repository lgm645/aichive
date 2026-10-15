import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
// Executor replay of original reviewer native forms; independent FAIL is retained.
import { load } from 'cheerio';
import { sanctionFixture } from './sanction-fixture';
import { syntheticPng } from './proof-fixtures';
const receipts:any[]=[];
function note(check:string,ok:boolean,observed:any){const r={check,result:ok?'PASS':'FAIL',observed};receipts.push(r);console.log(JSON.stringify(r));}
export function browser(origin:string){const jar=new Map<string,string>();return {request:async(path:string,body?:URLSearchParams,sentOrigin:string|null=origin)=>{
 const r=await fetch(origin+path,{method:body?'POST':'GET',redirect:'manual',body,headers:{Cookie:[...jar].map(([k,v])=>k+'='+v).join('; '),...(body&&sentOrigin!==null?{Origin:sentOrigin}:{})},signal:AbortSignal.timeout(20000)});
 for(const raw of r.headers.getSetCookie()){const pair=raw.split(';',1)[0],i=pair.indexOf('=');jar.set(pair.slice(0,i),pair.slice(i+1));}return r;
}};}
function form(html:string,op:string){const $=load(html),f=$(`form:has([name=operation][value=${op}])`).first();assert.equal(f.length,1,'Real rendered form exists');const fields=new URLSearchParams();f.find('input[name],select[name],textarea[name]').each((_,el)=>{const value=$(el).val();fields.set($(el).attr('name')!,Array.isArray(value)?value[0]:value??'');});return {fields,action:f.attr('action')!};}
async function probe(cap:string,transition:string){
 const f=await sanctionFixture(),{sql,manager,moderator,owner,rpc}=f,proofs:string[]=[];
 try{
  await sql`delete from auth_private.account_capabilities where account_id=${manager.account_id}`;
  await sql`insert into auth_private.account_capabilities(account_id,capability) values(${manager.account_id},${cap})`;
  const admin=browser(f.target.origin);assert.equal((await admin.request('/auth/actions',new URLSearchParams({operation:'login',email:manager.email,password:f.password,next:'/account/profile'}))).status,303);
  let page='',op='',subject='',table='',expected='';
  if(cap==='verification_reviewer'){
   const p=await rpc(moderator.client,'create_my_verification',{p_eligibility:'current_student',p_mime_type:'image/png',p_byte_size:syntheticPng.length});proofs.push(p.object_name);
   assert.equal((await moderator.client.storage.from('verification-proofs').upload(p.object_name,syntheticPng,{contentType:'image/png'})).error,null);
   await rpc(moderator.client,'finalize_my_verification',{p_application_id:p.application_id});page='/account/verification/reviewer/'+p.application_id;op='reject';subject=p.application_id;table='verification';expected='rejected';
  }else if(cap==='notice_source_manager'){
   const p=await rpc(owner.client,'create_notice_source_request',{p_name:'HTTP reviewer',p_url:`https://example.invalid/reviewer-${f.tag}`,p_reason:'private synthetic request'});subject=p.request_id;page='/notices/manage';op='review_request';table='notice';expected='rejected';
  }else if(cap==='qna_moderator'){page='/qna/moderation/'+f.caseId;op='review';subject=f.caseId;table='qna';expected='reviewing';}
  else{page='/admin/account-sanctions/'+f.caseId;op='warn';subject=owner.account_id;table='sanction';expected='warn';}
  const response=await admin.request(page);assert.equal(response.status,200);const saved=form(await response.text(),op);
  if(table==='verification'){const r=await admin.request('/account/verification/proof/'+subject);note(cap+' '+transition+' authorized proof HTTP',r.status===302,{status:r.status,cache:r.headers.get('cache-control')});}
  if(cap==='notice_source_manager'){saved.fields.set('state','rejected');saved.fields.set('public_reason','safe reviewer result');}
  for(const k of ['safe_reason','internal_reason'])if(saved.fields.has(k))saved.fields.set(k,k==='safe_reason'?'safe reason':'private review note');
  const state=async()=>table==='verification'?(await sql`select state s from auth_private.verification_applications where application_id=${subject}`)[0].s:table==='notice'?(await sql`select state s from notice_private.source_requests where request_id=${subject}`)[0].s:table==='qna'?(await sql`select status s from qna_private.report_cases where case_id=${subject}`)[0].s:(await sql`select count(*)::int s from auth_private.account_sanction_actions where subject_account_id=${subject}`)[0].s;
  const before=await state();
  for(const badOrigin of [null,'https://attacker.invalid']){const r=await admin.request(saved.action,saved.fields,badOrigin);note(cap+' '+transition+' CSRF origin gate',await state()===before,{status:r.status,message:new URL(r.headers.get('location')!).searchParams.get('message')});}
  if(transition==='grant'){await sql`delete from auth_private.account_capabilities where account_id=${manager.account_id} and capability=${cap}`;}else{await sql`update auth_private.operational_restrictions set restricted=true where account_id=${manager.account_id}`;}
  const denied=await admin.request(saved.action,saved.fields);note(cap+' '+transition+' currently denied saved form',await state()===before,{status:denied.status,message:new URL(denied.headers.get('location')!).searchParams.get('message')});
  const deniedPage=await admin.request(page),deniedHtml=await deniedPage.text(),deniedDom=load(deniedHtml);
  note(cap+' '+transition+' denied private detail HTTP',deniedDom(`form:has([name=operation][value=${op}])`).length===0&&!deniedHtml.includes('신고자만의 비공개 주장'),{status:deniedPage.status,privateFormPresent:deniedDom(`form:has([name=operation][value=${op}])`).length>0,cache:deniedPage.headers.get('cache-control')});
  if(table==='verification'){const r=await admin.request('/account/verification/proof/'+subject);note(cap+' '+transition+' denied proof HTTP',r.status===403,{status:r.status,cache:r.headers.get('cache-control')});}
  if(transition==='grant'){await sql`insert into auth_private.account_capabilities(account_id,capability) values(${manager.account_id},${cap})`;}else{await sql`update auth_private.operational_restrictions set restricted=false where account_id=${manager.account_id}`;}
  const replay=await admin.request(saved.action,saved.fields),after=await state();
  note(cap+' '+transition+' ABA exact native form POST',after===before,{status:replay.status,message:new URL(replay.headers.get('location')!).searchParams.get('message'),before,after,mutated:after!==before,cache:replay.headers.get('cache-control')});
  assert.equal(after,before,'Saved form must not become valid after either ABA');
  if(cap!=='account_sanction_manager'){
   const fresh=form(await (await admin.request(page)).text(),op);
   for(const [k,v]of saved.fields)if(!k.startsWith('expected_'))fresh.fields.set(k,v);
   for(const key of ['expected_grant_version','expected_restriction_version',...(table==='qna'?[]:['expected_resource_version'])]){
    for(const variant of ['missing','forged','duplicate']){
     const bad=new URLSearchParams(fresh.fields);if(variant==='missing')bad.delete(key);else if(variant==='forged')bad.set(key,'11111111-1111-4111-8111-111111111111');else bad.append(key,bad.get(key)!);
     const r=await admin.request(fresh.action,bad);note(cap+' '+key+' '+variant+' HTTP',await state()===before,{status:r.status,message:new URL(r.headers.get('location')!).searchParams.get('message')});
    }
   }
   const good=await admin.request(fresh.action,fresh.fields);note(cap+' '+transition+' freshly opened native form',await state()===expected,{status:good.status,message:new URL(good.headers.get('location')!).searchParams.get('message')});
   const applied=await state();await admin.request(saved.action,saved.fields);note(cap+' '+transition+' old replay after fresh action',await state()===applied,{unchanged:await state()===applied});
  }
 }finally{
  const ids=f.users.map(u=>u.account_id);
  if(proofs.length)assert.equal((await f.admin.storage.from('verification-proofs').remove(proofs)).error,null);
  await sql`delete from auth_private.verification_proofs where application_id in(select application_id from auth_private.verification_applications where account_id=any(${ids}::uuid[]))`;
  await sql`delete from notice_private.source_audit where actor_id=any(${ids}::uuid[])`;
  await sql`delete from notice_private.source_requests where requester_id=any(${ids}::uuid[])`;
  await f.cleanup();
 }
}
async function run(){for(const cap of ['verification_reviewer','notice_source_manager','qna_moderator','account_sanction_manager'])for(const transition of ['grant','restriction']){try{await probe(cap,transition)}catch(e:any){note(cap+' '+transition+' probe error',false,{code:e.code,message:e.message})}}}
run().finally(()=>{writeFileSync('.recon/issue28-admin-freshness-http-'+Date.now()+'.json',JSON.stringify({head:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8',windowsHide:true}).trim(),receipts},null,2)+'\n',{flag:'wx'});process.exitCode=receipts.some(r=>r.result==='FAIL')?1:0});
