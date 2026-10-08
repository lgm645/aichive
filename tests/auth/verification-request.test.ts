import assert from 'node:assert/strict';
import test from 'node:test';
import {verificationForm,validProofHeader} from '../../src/auth/verification-request';
import {syntheticPdf,syntheticPng} from './integration/proof-fixtures';
test('Verification forms refuse forged identities/privileged fields, duplicates, active MIME and oversized streamed bodies',async()=>{
  for(const body of ['operation=approve&application_id=x&reviewer_id=y','operation=cancel&account_id=x','operation=cancel&operation=approve','operation=unknown'])
    await assert.rejects(verificationForm(new Request('http://localhost/action',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body})),/invalid_input/);
  await assert.rejects(verificationForm(new Request('http://localhost/action',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:'a'.repeat(16385)})),/invalid_input/);
  assert.equal(validProofHeader(new TextEncoder().encode('<svg></svg>'),'image/png'),false);
  assert.equal(validProofHeader(new TextEncoder().encode('<html>'),'text/html'),false);
  assert.equal(validProofHeader(new TextEncoder().encode('%PDF-1.7'),'application/pdf'),true);
  const f=await verificationForm(new Request('http://localhost/action',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:'operation=cancel&application_id=x'}));assert.equal(f.operation,'cancel');
});

test('PDF and image MIME must match their bytes; truncated/active content cannot masquerade as permitted proof',()=>{
  const fixtures=[{mime:'application/pdf',bytes:syntheticPdf()},{mime:'image/png',bytes:syntheticPng},{mime:'image/jpeg',bytes:Buffer.from([255,216,255,224])}];
  for(const fixture of fixtures){
    assert.equal(validProofHeader(fixture.bytes,fixture.mime),true);
    for(const other of fixtures.filter(other=>other.mime!==fixture.mime))assert.equal(validProofHeader(fixture.bytes,other.mime),false);
  }
  for(const bytes of [Buffer.from('%PD'),Buffer.from('<html><script>bad</script></html>'),Buffer.from('<svg/>')])
    for(const fixture of fixtures)assert.equal(validProofHeader(bytes,fixture.mime),false);
  // Filenames/extensions do not confer permission; the server uses MIME/bytes.
});
