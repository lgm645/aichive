"use client";
import {useEffect,useState,useTransition} from "react";
import {useRouter} from "next/navigation";

interface RefreshReply {ok:boolean;code?:string;state?:string;succeeded?:number;failed?:number;skipped?:number;totalNew?:number;results?:{source:string;status:string}[];}
export function ManualRefresh({scope,source,active,available}:{scope:"all"|"mine"|"source";source?:string;active:boolean;available:boolean}){
 const router=useRouter(),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[until,setUntil]=useState(0),[remaining,setRemaining]=useState(0);
 const [reloading,reload]=useTransition();
 const [elapsed,setElapsed]=useState(0);
 const scopeLabel=scope==="mine"?"내가 구독한 활성 출처":scope==="source"?"선택한 출처":"전체 활성 출처";
 useEffect(()=>{if(!busy)return;const start=Date.now();setElapsed(0);const timer=setInterval(()=>setElapsed(Math.floor((Date.now()-start)/1000)),1000);return()=>clearInterval(timer);},[busy]);
 const canCollect=active&&available;
 useEffect(()=>{
  if(!until)return;
  const tick=()=>{const seconds=Math.max(0,Math.ceil((until-Date.now())/1000));setRemaining(seconds);if(!seconds)setUntil(0);};
  const timer=setInterval(tick,250);tick();return()=>clearInterval(timer);
 },[until]);
 const refresh=async()=>{
  if(busy||reloading||remaining)return;
  if(!canCollect){reload(()=>router.refresh());return;}
  const started=Date.now();setBusy(true);setMessage("선택한 출처에서 최신 공지를 확인하고 있습니다.");
  try{
   const response=await fetch("/api/refresh",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({scope,...(source?{source}:{})}),signal:AbortSignal.timeout(230000)});
   const data:RefreshReply=await response.json();
   if(!response.ok&&response.status!==502){setMessage(data.code==="unauthenticated"?"로그인 상태를 확인하고 다시 시도해 주세요.":"지금은 최신 공지를 확인할 수 없습니다. 저장된 공지를 계속 보여드립니다.");return;}
   const pending=(data.results??[]).filter(r=>r.status==="skipped").map(r=>r.source);
   let stillRunning=false,sharedUnknown=false,sharedFailed=0;
   if(pending.length){
    setMessage("다른 사용자의 확인 작업과 최근 결과를 함께 확인하고 있습니다.");
    for(let attempt=0;attempt<120;attempt++){
     const params=new URLSearchParams();for(const id of pending)params.append("source",id);
     const status=await fetch("/api/refresh?"+params,{cache:"no-store",signal:AbortSignal.timeout(10000)});
     const snapshot=await status.json();
     if(!status.ok||!Array.isArray(snapshot.health)||snapshot.health.length!==pending.length||snapshot.health.some((h:{source_id:string;status:string})=>!pending.includes(h.source_id)||!['running','success','failed'].includes(h.status))){sharedUnknown=true;break;}
     stillRunning=snapshot.health.some((h:{status:string})=>h.status==="running");
     sharedFailed=snapshot.health.filter((h:{status:string})=>h.status==="failed").length;
     if(!stillRunning)break;
     await new Promise(resolve=>setTimeout(resolve,1000));
    }
   }
   setMessage(sharedUnknown?"다른 확인 작업의 결과를 확인할 수 없습니다. 저장된 공지를 보여드립니다. 잠시 후 다시 확인해 주세요.":
    stillRunning?"다른 확인 작업이 아직 진행 중입니다. 저장된 공지를 보여드립니다. 잠시 후 다시 확인해 주세요.":
    sharedFailed?`함께 확인한 출처 중 ${sharedFailed}개 출처의 최근 수집이 실패했습니다. 해당 출처의 기존 공지를 유지합니다.`:
    data.state==="no_targets"?"현재 선택에서 수집할 활성 출처가 없습니다.":
    data.failed?`${data.succeeded??0}개 출처 확인, ${data.failed}개 출처 확인 실패. 실패한 출처의 기존 공지는 유지합니다.`:
    data.state==="partial_failure"?"공지는 확인했지만 일부 후속 처리가 완료되지 않았습니다. 저장된 결과를 다시 불러옵니다.":
    data.succeeded?`${data.succeeded}개 출처를 확인했습니다. 새 공지 ${data.totalNew??0}개. ${data.skipped?"일부 출처는 진행 중이거나 최근 확인한 결과를 함께 사용합니다.":""}`:
    "진행 중이거나 최근 5초 안에 확인한 출처의 저장된 결과를 불러왔습니다.");
  }catch{setMessage("최신 공지 확인 결과를 받지 못했습니다. 저장된 공지를 다시 불러옵니다.");}
  finally{
   reload(()=>router.refresh());
   setRemaining(Math.max(0,Math.ceil((started+5000-Date.now())/1000)));
   setUntil(started+5000);setBusy(false);
  }
 };
 return <div aria-label="공지 새로고침">
  <button type="button" onClick={refresh} disabled={busy||reloading||remaining>0} aria-busy={busy||reloading}>새로고침</button>
  {busy&&<p>{scopeLabel} 확인 중 · {elapsed}초 경과. 출처 수와 학교 응답에 따라 수분이 걸릴 수 있습니다. 기존 공지는 계속 읽을 수 있습니다.</p>}
  <p role="status">{reloading&&!canCollect?"저장된 공지 목록을 불러오는 중입니다.":message|| (canCollect?"최신 공지를 확인하고 목록을 갱신합니다.":"저장된 공지 목록을 다시 불러옵니다.")}{remaining>0&&` ${remaining}초 후 다시 시도할 수 있습니다.`}</p>
 </div>;
}
