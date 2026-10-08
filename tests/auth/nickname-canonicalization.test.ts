import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import generated from '../../src/auth/unicode-nickname-data.json';
import corpus from './unicode/normalization-corpus.json';
import { nicknameNfkc, nicknameComparisonKey, nicknameCharactersAllowed } from '../../src/auth/nickname-unicode';
import { normalizeNickname } from '../../src/auth/nickname';
import { databaseFixture, userA, userB } from './database-fixture';

test('Pinned Unicode 16 complete official NFKC conformance, runtime drift and generated SQL equality', async () => {
  assert.equal(process.versions.node, (await readFile('.node-version','utf8')).trim());
  assert.equal(process.versions.unicode,'16.0');
  assert.equal(generated.version,'16.0.0');
  assert.equal(corpus.length,19965);
  for(const columns of corpus) for(const value of columns) {
    assert.equal(nicknameNfkc(value),columns[3]);
    assert.equal(nicknameNfkc(value),value.normalize('NFKC'));
  }
  const data=await readFile('src/auth/unicode-nickname-data.json','utf8');
  assert.equal(createHash('sha256').update(data.replace(/\r\n/g,'\n')).digest('hex'),'e2b53b5f84b7c0c737f91b608e5ca34a1a446ef55dd4a803c7f77a66c53fca05');
  const template=await readFile('tests/auth/unicode/migration-007.template.sql','utf8');
  const sql=await readFile('supabase/migrations/202610070007_pinned_nickname_canonicalization.sql','utf8');
  assert.equal(sql.replace(/\r\n/g,'\n'),template.replace(/\r\n/g,'\n').replace('@@DATA@@',data.replace(/\r\n/g,'\n').trim().replaceAll("'","''")));
});

test('Pinned accepted characters, fold keys and normalization behavior preserve approved validation', () => {
  for(const [input,display,key] of [['  ＡＢ１２  ','AB12','ab12'],['\u{1ccf0}\u{1ccf0}','00','00'],['가나','가나','가나'],['A\u030aA','ÅA','åa'],['ΟΣ','ΟΣ','οσ'],['Straße','Straße','strasse'],['𐐀𐐁','𐐀𐐁','𐐨𐐩']]) {
    assert.equal(normalizeNickname(input),display);assert.equal(nicknameComparisonKey(display),key);
  }
  for(const s of ['','A','a b','a😀','ab!','a\u0001','a'.repeat(21),'q\u0301'])assert.throws(()=>normalizeNickname(s));
  assert.equal(normalizeNickname(' '.repeat(235)+'𐐀'.repeat(20)),'𐐀'.repeat(20));
  assert.throws(()=>normalizeNickname(' '.repeat(237)+'𐐀'.repeat(20)));
  // Complete L/N repertoire check against the pinned runtime oracle, including
  // new Unicode 16 letters/numbers and supplementary planes, not just examples.
  for(let cp=0;cp<=0x10ffff;cp++) {
    const c=String.fromCodePoint(cp);
    assert.equal(nicknameCharactersAllowed(c),/^[\p{L}\p{N}_-]$/u.test(c));
  }
});

test('Memory pinned DB canonicalizer blocks outlined duplicate and preserves losing claim/profile', async () => {
  const {db,asUser}=await databaseFixture();
  try {
    for(const user of [userA,userB])await asUser(user,tx=>tx.query('select public.ensure_my_account()'));
    await asUser(userA,tx=>tx.query("select public.set_my_nickname('00')"));
    await asUser(userB,tx=>tx.query("select public.set_my_nickname('PreviousB')"));
    const before=(await db.query('select * from auth_private.nickname_claims order by account_id')).rows;
    await assert.rejects(asUser(userB,tx=>tx.query('select public.set_my_nickname($1)',['\u{1ccf0}\u{1ccf0}'])),/duplicate key/);
    assert.deepEqual((await db.query('select * from auth_private.nickname_claims order by account_id')).rows,before);
    assert.equal((await asUser(userB,tx=>tx.query<{nickname:string}>('select nickname from public.account_profiles'))).rows[0].nickname,'PreviousB');
  }finally{await db.close();}
});

test('Forward 007 canonical collision atomically aborts with profiles/reservations/functions unchanged', async () => {
  const {db,asUser,migrations}=await databaseFixture({applyMigrations:false});
  try {
    const forward=migrations.find(m=>m.name==='202610070007_pinned_nickname_canonicalization.sql')!;
    for(const m of migrations.filter(m=>m.name<forward.name))await db.exec(m.sql);
    for(const [user,name]of [[userA,'00'],[userB,'\u{1ccf0}\u{1ccf0}']]) {
      await asUser(user,tx=>tx.query('select public.ensure_my_account()'));await asUser(user,tx=>tx.query('select public.set_my_nickname($1)',[name]));
    }
    await asUser(userA,tx=>tx.query('select public.withdraw_my_account()'));
    const before=(await db.query('select * from auth_private.nickname_claims order by account_id')).rows;
    const profiles=(await db.query('select * from public.account_profiles order by account_id')).rows;
    await assert.rejects(db.exec(forward.sql),/canonicalization conflict/);await db.exec('rollback');
    assert.deepEqual((await db.query('select * from auth_private.nickname_claims order by account_id')).rows,before);
    assert.deepEqual((await db.query('select * from public.account_profiles order by account_id')).rows,profiles);
    assert.equal((await db.query<{routine:null}>("select to_regprocedure('auth_private.nickname_nfkc(text)') as routine")).rows[0].routine,null);
  }finally{await db.close();}
});
