import assert from "node:assert/strict";
import test from "node:test";
import { fieldProblem, serverField } from "../../src/ui/field-validation";

test("field recovery distinguishes missing, whitespace, type, length and file problems without changing values",()=>{
  assert.match(fieldProblem({value:"",required:true,validity:{valueMissing:true}}),/필수/);
  assert.match(fieldProblem({value:"   ",required:true,type:"textarea"}),/필수/);
  assert.match(fieldProblem({value:"bad",type:"email",validity:{typeMismatch:true}}),/이메일 주소/);
  assert.match(fieldProblem({value:"123",minLength:8}),/최소 8자/);
  assert.match(fieldProblem({value:"abcdef",maxLength:5}),/최대 5자/);
  assert.equal(fieldProblem({value:"        ",type:"password",required:true,minLength:8}),"","password whitespace is preserved");
  const file={name:"합성.png",type:"image/png",size:10};
  assert.equal(fieldProblem({value:"synthetic",type:"file",files:[file],accept:"image/png",maxBytes:1024}),"");
  assert.match(fieldProblem({value:"synthetic",type:"file",files:[{...file,size:2*1024*1024}],maxBytes:1024*1024}),/1 MiB/);
  assert.match(fieldProblem({value:"synthetic",type:"file",files:[{...file,type:"image/svg+xml"}],accept:"image/png,image/jpeg"}),/파일 형식/);
  assert.match(fieldProblem({value:"synthetic",type:"file",files:[{...file,size:0}]}),/비어 있는/);
  assert.equal(file.name,"합성.png");assert.equal(file.size,10);
});

test("only explicit safe server codes identify a field; generic authority or transport errors do not guess",()=>{
  const names=["nickname","body","evidence","expected_version"];
  assert.equal(serverField("nickname_taken",names),"nickname");assert.equal(serverField("invalid_evidence",names),"evidence");
  assert.equal(serverField("invalid_evidence",["proof"]),undefined);
  for(const code of ["invalid_input","unavailable","forbidden","conflict","stale_admin_form","unauthenticated"])assert.equal(serverField(code,names),undefined);
});
