import {NextRequest,NextResponse} from 'next/server';
import {routeAuth} from '../../../../auth/context';
import {reviewerProof} from '../../../../../auth/verification';
import {proofSigner} from '../../../../../platform/auth/verification-storage';
export async function GET(request:NextRequest,{params}:{params:Promise<{id:string}>}){
  const response=new NextResponse(null,{status:302});response.headers.set('Cache-Control','private, no-store, max-age=0');
  response.headers.set('Referrer-Policy','no-referrer');
  response.headers.set('X-Content-Type-Options','nosniff');
  try{
    const {client}=routeAuth(request,response),{id}=await params;
    const proof=await reviewerProof(client,id,proofSigner(process.env));
    response.headers.set('Location',proof.signed_url);return response;
  }catch{return new NextResponse('증빙 접근 권한을 확인할 수 없습니다.',{status:403,headers:{'Cache-Control':'private, no-store','Content-Type':'text/plain; charset=utf-8','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}});}
}
