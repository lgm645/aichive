import { NoticeError } from "./public";
import { refreshSelection } from "./manual-refresh";

export async function refreshRequest(request:Request){
 if(request.headers.get("content-type")?.split(";")[0].trim().toLowerCase()!=="application/json")throw new NoticeError("invalid_input");
 const length=Number(request.headers.get("content-length")??0);
 if(!Number.isFinite(length)||length<0||length>1024)throw new NoticeError("invalid_input");
 const reader=request.body?.getReader();if(!reader)throw new NoticeError("invalid_input");
 const chunks:Uint8Array[]=[];let size=0,timer:ReturnType<typeof setTimeout>|undefined;
 const expired=new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(new NoticeError("invalid_input")),5000);});
 try{
  while(true){const {done,value}=await Promise.race([reader.read(),expired]);if(done)break;
   size+=value.byteLength;if(size>1024)throw new NoticeError("invalid_input");chunks.push(value);}
  const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
  return refreshSelection(JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes)));
 }catch{throw new NoticeError("invalid_input");}
 finally{clearTimeout(timer);await reader.cancel().catch(()=>undefined);reader.releaseLock();}
}
