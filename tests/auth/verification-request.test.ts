import assert from 'node:assert/strict';
import test from 'node:test';
import {verificationForm,validProofHeader} from '../../src/auth/verification-request';
test('Verification forms refuse forged identities/privileged fields, duplicates, active MIME and oversized streamed bodies',async()=>{
  for(const body of ['operation=approve&application_id=x&reviewer_id=y','operation=cancel&account_id=x','operation=cancel&operation=approve','operation=unknown'])
    await assert.rejects(verificationForm(new Request('http://localhost/action',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body})),/invalid_input/);
  await assert.rejects(verificationForm(new Request('http://localhost/action',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:'a'.repeat(16385)})),/invalid_input/);
  assert.equal(validProofHeader(new TextEncoder().encode('<svg></svg>'),'image/png'),false);
  assert.equal(validProofHeader(new TextEncoder().encode('<html>'),'text/html'),false);
  assert.equal(validProofHeader(new TextEncoder().encode('%PDF-1.7'),'application/pdf'),true);
  const f=await verificationForm(new Request('http://localhost/action',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:'operation=cancel&application_id=x'}));assert.equal(f.operation,'cancel');
});
