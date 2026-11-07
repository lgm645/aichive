import assert from "node:assert/strict";
import test from "node:test";
import { NextResponse } from "next/server";
import { formResponse } from "../../src/app/form-response";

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
