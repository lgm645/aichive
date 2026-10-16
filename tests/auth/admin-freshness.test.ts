import assert from 'node:assert/strict';
import test from 'node:test';
import {randomUUID} from 'node:crypto';
import {databaseFixture,userA,userB} from './database-fixture';
import {adminMutationArgs,resourceAdminMutationArgs} from '../../src/auth/admin-freshness';
import {moderationForm} from '../../src/app/qna/reports/request';
import {verificationForm} from '../../src/auth/verification-request';
import {noticeForm} from '../../src/notices/request';

const denied=(code:string)=>(e:unknown)=>!!e&&typeof e==='object'&&'code'in e&&e.code===code;
for(const cap of ['verification_reviewer','notice_source_manager','qna_moderator']) test(`${cap}: raw saved RPC denies missing/forged authority, both ABA, and replay; fresh form succeeds`,async()=>{
  const f=await databaseFixture();
  const query=async(who:string|null,sql:string,args:unknown[]=[])=> (await f.asUser(who,tx=>tx.query<{v:any}>(sql,args))).rows[0]?.v;
  try{
    for(const u of[userA,userB])await query(u,'select public.ensure_my_account() v');
    const actor=(await f.db.query<{account_id:string}>('select account_id from auth_private.accounts where auth_user_id=$1',[userB])).rows[0].account_id;
    const grant=()=>f.db.query('insert into auth_private.account_capabilities(account_id,capability) values($1,$2)',[actor,cap]);await grant();
    if(cap!=='verification_reviewer'){
      await f.db.exec("update auth_private.member_verifications set state='verified',verified_cohort=26");
      await query(userA,"select public.set_my_nickname('관리자버전검증') v");
    }
    for(const cycle of ['grant','restriction']){
      let sql='',base:unknown[]=[],context:any,read:()=>Promise<any>;
      if(cap==='verification_reviewer'){
        const a=await query(userA,"select public.create_my_verification('current_student','image/png',8) v");
        await f.db.query("insert into storage.objects(bucket_id,name,metadata) values('verification-proofs',$1,'{\"mimetype\":\"image/png\",\"size\":8}')",[a.object_name]);
        await query(userA,'select public.finalize_my_verification($1) v',[a.application_id]);
        read=async()=> (await query(userB,'select public.reviewer_verifications($1) v',[a.application_id]))[0].management;
        sql="select public.decide_verification($1,'rejected','ineligible',null,$2,$3,$4) v";base=[a.application_id];
        await assert.rejects(query(userB,"select public.decide_verification($1,'rejected','ineligible') v",base),denied('40001'));
      }else if(cap==='notice_source_manager'){
        const a=await query(userA,"select public.create_notice_source_request('검증 출처',$1,'검토 사유') v",['https://example.invalid/'+cycle]);
        read=async()=> (await query(userB,'select public.list_notice_source_requests(1,50,true) v')).requests.find((r:any)=>r.request_id===a.request_id).management;
        sql="select public.review_notice_source_request($1,'rejected','안전한 처리 사유',null,$2,$3,$4) v";base=[a.request_id];
        await assert.rejects(query(userB,"select public.review_notice_source_request($1,'rejected','안전한 처리 사유') v",base),denied('40001'));
      }else{
        const q=await query(userA,"select public.create_qna_question('공개 질문','검토할 질문 본문','academic') v");
        const receipt=await query(userB,"select public.submit_qna_report('question','question',$1,'other','비공개 신고') v",[q]);
        const c=(await f.db.query<{case_id:string;version:string}>('select case_id,version from qna_private.report_cases where receipt_id=$1',[receipt.receipt_id])).rows[0];
        read=async()=> (await query(userB,'select public.get_qna_moderation_case($1) v',[c.case_id])).management;
        sql="select public.moderate_qna_report($1,$2,'review',null,null,null,null,$3,$4) v";base=[c.case_id,c.version];
        await assert.rejects(query(userB,"select public.moderate_qna_report($1,$2,'review',null,null) v",base),denied('40001'));
      }
      context=await read!();const tokens=()=>[context.grant_version,context.restriction_version,...(context.resource_version?[context.resource_version]:[])];
      const saved=[...base,...tokens()];
      await assert.rejects(query(userB,sql,[...base,randomUUID(),...tokens().slice(1)]),denied('40001'));
      await assert.rejects(query(userB,sql,[...base,tokens()[0],randomUUID(),...tokens().slice(2)]),denied('40001'));
      await assert.rejects(query(userA,sql,saved),denied('42501'));
      if(cycle==='grant')await f.db.query('delete from auth_private.account_capabilities where account_id=$1 and capability=$2',[actor,cap]);
      else await f.db.query('update auth_private.operational_restrictions set restricted=true where account_id=$1',[actor]);
      await assert.rejects(query(userB,sql,saved),denied('42501'));
      if(cycle==='grant')await grant();else await f.db.query('update auth_private.operational_restrictions set restricted=false where account_id=$1',[actor]);
      await assert.rejects(query(userB,sql,saved),denied('40001'));
      context=await read!();await query(userB,sql,[...base,...tokens()]);
      await assert.rejects(query(userB,sql,saved),denied('40001'),'Old authority cannot replay after a fresh action');
    }
  }finally{await f.db.close();}
});

test('Native admin forms reject duplicates; missing or non-UUID preconditions never reach mutation services',async()=>{
  const v=randomUUID(),tokens={expected_grant_version:v,expected_restriction_version:randomUUID(),expected_resource_version:randomUUID()};
  const fail=()=>Error('reload');
  for(const k of Object.keys(tokens))for(const value of [null,undefined,'',{},'forged',v+' ']){
    assert.throws(()=>resourceAdminMutationArgs({...tokens,[k]:value},fail),/reload/);
  }
  assert.throws(()=>adminMutationArgs({},fail),/reload/);
  const request=(body:URLSearchParams)=>new Request('https://example.invalid/actions',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body});
  const forms:{parse:(r:Request)=>Promise<unknown>;body:Record<string,string>}[]=[{parse:verificationForm,body:{operation:'reject',application_id:v,reason:'ineligible',...tokens}},
    {parse:noticeForm,body:{operation:'defaults',reason:'안전한 사유',...tokens}},
    {parse:(r:Request)=>moderationForm(r,'moderator'),body:{operation:'review',case_id:v,expected_version:v,expected_grant_version:tokens.expected_grant_version,expected_restriction_version:tokens.expected_restriction_version}}];
  for(const f of forms){const p=new URLSearchParams(f.body);await f.parse(request(p));for(const k of ['expected_grant_version','expected_restriction_version']){const duplicate=new URLSearchParams(p);duplicate.append(k,v);await assert.rejects(f.parse(request(duplicate)));}}
});
