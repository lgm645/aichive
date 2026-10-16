import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {sanctionFixture} from './sanction-fixture';
import {syntheticPng} from './proof-fixtures';
import {disposableEdge} from '../../qna/integration/browser-fixture';

const receipts:Record<string,unknown>[]=[];
let stage='setup';
async function probe(edge:Awaited<ReturnType<typeof disposableEdge>>,cap:string,cycle:string,width:number){
  const f=await sanctionFixture(),{sql,manager,moderator,owner,rpc}=f,proofs:string[]=[];
  try{
    stage=cap+' / '+cycle+' / '+width;
    await sql`delete from auth_private.account_capabilities where account_id=${manager.account_id}`;
    await sql`insert into auth_private.account_capabilities(account_id,capability) values(${manager.account_id},${cap})`;
    const ctx=await edge.context();await ctx.viewport(width);
    await ctx.navigate(f.target.origin+'/login');await ctx.submit('login',{email:manager.email,password:f.password});
    let page='',operation='',subject='',expected='',fields:Record<string,string>={};
    if(cap==='verification_reviewer'){
      const p=await rpc(moderator.client,'create_my_verification',{p_eligibility:'current_student',p_mime_type:'image/png',p_byte_size:syntheticPng.length});proofs.push(p.object_name);
      assert.equal((await moderator.client.storage.from('verification-proofs').upload(p.object_name,syntheticPng,{contentType:'image/png'})).error,null);
      await rpc(moderator.client,'finalize_my_verification',{p_application_id:p.application_id});
      page='/account/verification/reviewer/'+p.application_id;operation='reject';subject=p.application_id;expected='rejected';fields={reason:'insufficient_evidence'};
    }else if(cap==='notice_source_manager'){
      const p=await rpc(owner.client,'create_notice_source_request',{p_name:'모바일 폼 검증',p_url:`https://example.invalid/mobile-${f.tag}`,p_reason:'합성 요청'});
      page='/notices/manage';operation='review_request';subject=p.request_id;expected='rejected';fields={state:'rejected',public_reason:'합성 안전 안내'};
    }else{
      page='/qna/moderation/'+f.caseId;operation='review';subject=f.caseId;expected='reviewing';fields={internal_reason:'합성 검토'};
    }
    const state=async()=>cap==='verification_reviewer'?(await sql`select state s from auth_private.verification_applications where application_id=${subject}`)[0].s:
      cap==='notice_source_manager'?(await sql`select state s from notice_private.source_requests where request_id=${subject}`)[0].s:
      (await sql`select status s from qna_private.report_cases where case_id=${subject}`)[0].s;
    await ctx.navigate(f.target.origin+page);
    const selector=`form:has([name=operation][value=${operation}])`;
    const observed=await ctx.evaluate(`(()=>{const f=document.querySelector(${JSON.stringify(selector)});return {grant:f?.querySelector('[name=expected_grant_version]')?.value,restriction:f?.querySelector('[name=expected_restriction_version]')?.value,overflow:document.documentElement.scrollWidth>innerWidth};})()`);
    assert.match(observed.grant,/^[a-f0-9-]{36}$/);assert.match(observed.restriction,/^[a-f0-9-]{36}$/);assert.equal(observed.overflow,false);
    const before=await state();
    if(cycle==='grant'){
      await sql`delete from auth_private.account_capabilities where account_id=${manager.account_id} and capability=${cap}`;
      await sql`insert into auth_private.account_capabilities(account_id,capability) values(${manager.account_id},${cap})`;
    }else{
      await sql`update auth_private.operational_restrictions set restricted=true where account_id=${manager.account_id}`;
      await sql`update auth_private.operational_restrictions set restricted=false where account_id=${manager.account_id}`;
    }
    // Submit the still-open native form: do not fetch replacement tokens.
    await ctx.submit(operation,fields);assert.equal(await state(),before);
    assert.equal(await ctx.evaluate("document.body.innerText.includes('새로')"),true);
    if(cap==='verification_reviewer')assert.equal(await ctx.evaluate("getComputedStyle(document.querySelector('main [role=status]')).color"),'rgb(26, 26, 26)','Refresh guidance is readable on the existing light background');
    assert.ok(['conflict','stale_admin_form'].includes(await ctx.evaluate("new URLSearchParams(location.search).get('message')")));
    await ctx.screenshot('moderation',width,`admin-freshness-${cap}-${cycle}-${f.tag}`);
    await ctx.navigate(f.target.origin+page);
    const fresh=await ctx.evaluate(`(()=>{const f=document.querySelector(${JSON.stringify(selector)});return {grant:f.querySelector('[name=expected_grant_version]').value,restriction:f.querySelector('[name=expected_restriction_version]').value};})()`);
    assert.notEqual(cycle==='grant'?fresh.grant:fresh.restriction,cycle==='grant'?observed.grant:observed.restriction);
    await ctx.evaluate(`(()=>{const f=document.querySelector(${JSON.stringify(selector)});for(const [k,v]of Object.entries(${JSON.stringify(fields)}))f.querySelector('[name="'+k+'"]').value=v;return true;})()`);
    await ctx.keyboard(selector+' button[type=submit]');assert.equal(await state(),expected);
    assert.equal(await ctx.evaluate('document.documentElement.scrollWidth<=innerWidth'),true);
    receipts.push({cap,cycle,width,result:'PASS',savedNativeFormDenied:true,freshKeyboardSubmit:true,noHorizontalOverflow:true});
    console.log('PASS actual044 mobile browser: '+stage);
  }finally{
    const ids=f.users.map(u=>u.account_id);
    if(proofs.length)assert.equal((await f.admin.storage.from('verification-proofs').remove(proofs)).error,null);
    await sql`delete from auth_private.verification_proofs where application_id in(select application_id from auth_private.verification_applications where account_id=any(${ids}::uuid[]))`;
    await sql`delete from notice_private.source_audit where actor_id=any(${ids}::uuid[])`;
    await sql`delete from notice_private.source_requests where requester_id=any(${ids}::uuid[])`;
    await f.cleanup();
  }
}
async function run(){
  const edge=await disposableEdge(28);
  try{for(const cap of ['verification_reviewer','notice_source_manager','qna_moderator'])for(const width of [390,320])for(const cycle of ['grant','restriction'])await probe(edge,cap,cycle,width);}
  finally{await edge.close();}
}
run().catch((e:any)=>{receipts.push({result:'FAIL',stage,code:e.code,name:e.name,source:e.stack?.match(/admin-freshness-browser\.ts:\d+:\d+/)?.[0]});console.error(receipts.at(-1));process.exitCode=1;})
  .finally(()=>writeFileSync('.recon/issue28-admin-freshness-browser-'+Date.now()+'.json',JSON.stringify({head:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8',windowsHide:true}).trim(),receipts},null,2)+'\n',{flag:'wx'}));
