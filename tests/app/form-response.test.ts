import assert from "node:assert/strict";
import test from "node:test";
import { NextResponse } from "next/server";
import { formResponse } from "../../src/app/form-response";
import { listContext } from "../../src/ui/list-context";

test("enhancement preserves exact server destination, privacy headers and cookies; native 303 stays unchanged", async () => {
  const destination="https://aichive.example/qna/a?answers=2&message=answer_created#answer-b";
  const response=new NextResponse(null,{status:303,headers:{Location:destination,"Cache-Control":"private, no-store","Vary":"Accept"}});
  response.cookies.set("synthetic-session","test-only",{httpOnly:true,secure:true,sameSite:"lax"});
  response.cookies.set("synthetic-routing","test-only-routing",{httpOnly:true,secure:true,sameSite:"lax"});
  assert.equal(formResponse(new Request("https://aichive.example/qna/actions"),response),response);
  assert.equal(response.status,303); assert.equal(response.headers.get("Location"),destination);
  const enhanced=formResponse(new Request("https://aichive.example/qna/actions",{headers:{"X-Aichive-UI":"resilient-form"}}),response);
  assert.equal(enhanced.status,200); assert.deepEqual(await enhanced.json(),{destination});
  assert.equal(enhanced.headers.get("Cache-Control"),"private, no-store"); assert.equal(enhanced.headers.get("Set-Cookie"),response.headers.get("Set-Cookie"));
  assert.deepEqual(enhanced.headers.getSetCookie(),response.headers.getSetCookie());
  assert.equal(enhanced.headers.get("Location"),null); assert.match(enhanced.headers.get("Vary")!,/Accept.*X-Aichive-UI/);
});

test("successful native and enhanced actions retain only a safe list context; auth next behavior stays separate",async()=>{
  for(const context of ["/qna/moderation?q=내용&status=reviewing&page=2","https://elsewhere.example","/qna?q=a&q=b"]){
    const request=new Request("https://aichive.example/qna/moderation/actions?returnTo="+encodeURIComponent(context));
    const response=new NextResponse(null,{status:303,headers:{Location:"https://aichive.example/qna/moderation/id?message=moderation_updated#result"}});
    const returned=formResponse(request,response), url=new URL(returned.headers.get("Location")!);
    assert.equal(returned.status,303);assert.equal(url.hash,"#result");
    assert.equal(url.searchParams.get("returnTo"),context.startsWith("/qna/moderation?")?listContext(context):null);
  }
  const response=new NextResponse(null,{status:303,headers:{Location:"https://aichive.example/login"}});
  formResponse(new Request("https://aichive.example/auth/actions?returnTo=%2Fqna"),response);
  assert.equal(response.headers.get("Location"),"https://aichive.example/login");
});

test("a queue action returning to the same queue reapplies filter and page beside the outcome", async () => {
  const location = "https://aichive.example/qna/moderation?message=reconsideration_updated#item";
  const request = new Request("https://aichive.example/qna/moderation/actions?returnTo=" + encodeURIComponent("/qna/moderation?q=가람&status=pending&page=2"), { headers: { "X-Aichive-UI": "resilient-form" } });
  const response = new NextResponse(null, { status: 303, headers: { Location: location } });
  const { destination } = await formResponse(request, response).json();
  const url = new URL(destination);
  assert.equal(url.searchParams.get("q"), "가람");
  assert.equal(url.searchParams.get("status"), "pending");
  assert.equal(url.searchParams.get("page"), "2");
  assert.equal(url.searchParams.get("message"), "reconsideration_updated");
  assert.equal(url.hash, "#item");
});

test("duplicate returnTo values cannot select a destination or change its existing query", async () => {
  const destination = "https://aichive.example/qna?message=question_deleted";
  const query = new URLSearchParams([["returnTo", "/qna?q=first&page=2"], ["returnTo", "/notices"]]);
  const request = new Request("https://aichive.example/qna/actions?" + query, { headers: { "X-Aichive-UI": "resilient-form" } });
  const response = new NextResponse(null, { status: 303, headers: { Location: destination } });
  assert.deepEqual(await formResponse(request, response).json(), { destination });
});
