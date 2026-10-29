// Framework regression only: real Q&A GET + actual optimized Next server,
// with explicit synthetic auth/storage substitutes. Never connects to a DB.
import assert from 'node:assert/strict';
import { readFile, writeFile, mkdir, mkdtemp } from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import http from 'node:http';
import ts from 'typescript';

const root = process.cwd();
const parent = path.join(root, 'tests/runtime/generated');
await mkdir(parent, { recursive: true });
const target = await mkdtemp(path.join(parent, 'probe-'));
assert.equal(path.dirname(target), parent);
// Generated output is ignored. Clean it separately after all Next processes exit;
// synchronous recursive cleanup during Node shutdown can fail on Windows.
const next = path.join(root, 'node_modules/next/dist/bin/next');
const env = { ...process.env, NODE_ENV: 'production', DB_DRIVER: 'pglite', PGLITE_DATA: 'memory://', NEXT_TELEMETRY_DISABLED: '1' };
for (const key of Object.keys(env)) if (/SUPABASE|DATABASE_URL|APP_ORIGIN/.test(key)) delete env[key];
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
async function poll(fn, ready, timeout = 15000) {
  const end = Date.now() + timeout;
  do { const value = await fn(); if (ready(value)) return value; await pause(40); } while (Date.now() < end);
  throw Error('Bounded framework observation timed out');
}
async function put(name, value) { const f = path.join(target, name); await mkdir(path.dirname(f), { recursive: true }); await writeFile(f, value); }
await put('package.json', '{"private":true,"type":"module"}');
await put('next.config.mjs', 'export default {distDir:".next",turbopack:{root:'+JSON.stringify(root)+'}};');
await put('app/layout.js', 'import React from "react";export default function Layout({children}){return React.createElement("html",null,React.createElement("body",null,children));}');
const searchImport = path.relative(path.join(target, 'app/search'), path.join(root, 'src/app/notices/notice-feed.tsx')).replaceAll('\\', '/');
await put('app/search/page.jsx', `
import {NoticeSearch} from ${JSON.stringify(searchImport)};
export default async function Page({searchParams}){const p=await searchParams;return <main>
<NoticeSearch path="/search" sources={[{source_id:'demo-source',display_name:'합성 학사공지'}]} source={p.source??''} category={p.category??''} q={p.q??''}/>
<p>합성 GET 검토 · 저장 없음</p></main>;}
`);
await put('app/fixture.js', `
const state=globalThis.__aichiveNextLifecycle??=new Map();
export class QnaError extends Error { constructor(code){super(code);this.code=code;} }
export class EvidenceDeliveryError extends QnaError {}
export const publicId=value=>String(value);
export const routeAuth=()=>({client:{synthetic:true}});
export const records=state;
export async function openQnaEvidenceDelivery(_env,_client,id){
  let release;const gate=new Promise(resolve=>{release=resolve;});
  const item={id,release,read:false,finish:0,active:true,aborted:false};state.set(id,item);
  return {
    async read(signal){item.read=true;signal.addEventListener('abort',()=>{item.aborted=true;},{once:true});
      await gate;
      if(!item.active||id==='denied')throw new EvidenceDeliveryError('not_found');
      return {mimeType:'image/png',bytes:new Uint8Array(1024*1024).fill(37)};
    },
    async finishAfterResponse(){item.finish++;if(id==='failed-finish')throw Error('SYNTHETIC_FINISH_FAILURE');item.active=false;}
  };
}`);
await put('app/control/route.js', `
import {records} from '../fixture.js';
export const dynamic='force-dynamic';
export async function GET(request){const id=new URL(request.url).searchParams.get('id');const r=records.get(id);
return Response.json(r?{id:r.id,read:r.read,finish:r.finish,active:r.active,aborted:r.aborted}:null);}
export async function POST(request){const id=new URL(request.url).searchParams.get('id');records.get(id)?.release();return Response.json({synthetic:true});}
`);
let source = await readFile(path.join(root, 'src/app/qna/evidence/[id]/route.ts'), 'utf8');
// Preserve the real handler body, callback registration and response/error paths.
// Only its four feature imports are replaced with the explicit test substitutes.
const imports = ['../../../auth/context', '../../../../platform/qna/evidence-vault', '../../../../qna/public', '../../../../qna/validation'];
for (const name of imports) { assert.ok(source.includes('"'+name+'"')); source = source.replace('"'+name+'"', '"../../fixture.js"'); }
await put('app/image/[id]/route.js', ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText);
async function run(args) {
  const child=spawn(process.execPath,[next,...args],{cwd:root,env,stdio:'inherit',windowsHide:true});
  const [code]=await once(child,'exit');assert.equal(code,0,'Next build must pass');
}
await run(['build',target]);
const reservation=http.createServer();await new Promise(resolve=>reservation.listen(0,'127.0.0.1',resolve));
const port=reservation.address().port;await new Promise(resolve=>reservation.close(resolve));
const origin='http://127.0.0.1:'+port;
const child=spawn(process.execPath,[next,'start',target,'--hostname','127.0.0.1','--port',String(port)],{env,cwd:root,stdio:'inherit',windowsHide:true});
const get=id=>fetch(origin+'/control?id='+id).then(r=>r.json());
const release=id=>fetch(origin+'/control?id='+id,{method:'POST'});
try {
  await poll(async()=>{if(child.exitCode!==null)throw Error('Fixture server exited');try{return(await fetch(origin+'/control')).status;}catch{return 0;}},x=>x===200);
  for(const id of ['normal','denied','failed-finish']){
    const response=fetch(origin+'/image/'+id);
    await poll(()=>get(id),x=>x?.read);
    await pause(120);assert.equal((await get(id)).finish,0,'after must not finish during held preparation');
    await release(id);const r=await response;const bytes=new Uint8Array(await r.arrayBuffer());
    assert.equal(r.status,id==='denied'?404:200);
    assert.match(r.headers.get('cache-control'),/private/);assert.match(r.headers.get('cache-control'),/no-store/);
    assert.equal(r.headers.get('x-content-type-options'),'nosniff');
    if(id!=='denied'){assert.equal(bytes.length,1024*1024);assert.ok(bytes.every(b=>b===37));}
    const done=await poll(()=>get(id),x=>x?.finish===1);assert.equal(done.active,id==='failed-finish');
    console.log('PASS real Next / actual Q&A GET lifecycle:',id);
  }
  const controller=new AbortController();
  const request=fetch(origin+'/image/disconnect',{signal:controller.signal}).catch(()=>null);
  await poll(()=>get('disconnect'),x=>x?.read);controller.abort();await request;
  const ended=await poll(()=>get('disconnect'),x=>x?.finish===1);assert.equal(ended.active,false);
  await release('disconnect');await pause(120);assert.equal((await get('disconnect')).finish,1);
  console.log('PASS real Next / actual Q&A GET lifecycle: disconnect before preparation completes');
  console.log('PASS 4 lifecycle cases; synthetic auth/storage only, no provider/RLS/CDN claim');
  if(process.argv.includes('--serve')){
    console.log('Synthetic actual Next search verification: '+origin+'/search');
    await new Promise(resolve=>process.once('SIGINT',resolve));
  }
} finally {
  if(child.exitCode===null){const ended=once(child,'exit');child.kill();await ended;}
}
