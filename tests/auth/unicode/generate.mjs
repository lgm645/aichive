import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

// Explicit offline regeneration from the complete official Unicode 16 UCD.
// Download the four named files from https://www.unicode.org/Public/16.0.0/ucd/
// into a temporary directory; hashes refuse another version or modified input.
const hashes = {
  'UnicodeData.txt': 'ff58e5823bd095166564a006e47d111130813dcf8bf234ef79fa51a870edb48f',
  'DerivedNormalizationProps.txt': '4d4c03892dea9146d674b686e495df2d55a28d071ac474041d73518f887abddc',
  'CaseFolding.txt': '6f1f9c588eb4a5c718d9e8f93b782685e5c7fec872cf05e8e6878053599e09bb',
  'NormalizationTest.txt': 'd811971453e7075e1ad56fb1b301eece5aa80757b81f6156e74a1bfb3ae5ceb1',
};
assert.ok(process.argv[2], 'Provide the temporary Unicode 16 UCD directory');
const inputs = Object.fromEntries(Object.entries(hashes).map(([name, hash]) => {
  const bytes = readFileSync(path.join(process.argv[2], name));
  assert.equal(createHash('sha256').update(bytes).digest('hex'), hash, name);
  return [name, bytes.toString('utf8')];
}));
const text = codes => String.fromCodePoint(...codes.trim().split(/\s+/).map(c => parseInt(c, 16)));
const raw = new Map(), classes = {}, composition = {}, fold = {}, allowed = [], exclusions = new Set();
for (const line of inputs['DerivedNormalizationProps.txt'].split('\n')) {
  const [range, property] = line.split('#')[0].trim().split(/\s*;\s*/);
  if (property !== 'Full_Composition_Exclusion') continue;
  const [first, last = first] = range.split('..').map(n => parseInt(n, 16));
  for (let cp = first; cp <= last; cp++) exclusions.add(cp);
}
let rangeStart;
for (const line of inputs['UnicodeData.txt'].trim().split('\n')) {
  const fields = line.split(';'), cp = parseInt(fields[0], 16), letter = String.fromCodePoint(cp);
  if (Number(fields[3])) classes[letter] = Number(fields[3]);
  if (fields[5]) {
    const compatible = fields[5].startsWith('<'), mapping = text(fields[5].replace(/^<[^>]+>\s*/, ''));
    raw.set(cp, mapping);
    if (!compatible && [...mapping].length === 2 && !exclusions.has(cp)) composition[mapping] = letter;
  }
  if (!/^[LN]/.test(fields[2])) continue;
  if (fields[1].endsWith(', First>')) { rangeStart = cp; continue; }
  if (fields[1].endsWith(', Last>')) { allowed.push([rangeStart, cp]); rangeStart = undefined; }
  else allowed.push([cp, cp]);
}
const allowedRanges = [];
for (const [first, last] of allowed) {
  const previous = allowedRanges.at(-1);
  if (previous && previous[1] + 1 === first) previous[1] = last;
  else allowedRanges.push([first, last]);
}
const expand = cp => {
  // Hangul decomposition/composition stays algorithmic in both implementations.
  if (cp >= 0xac00 && cp <= 0xd7a3) {
    const s = cp - 0xac00, tail = s % 28;
    return String.fromCodePoint(0x1100 + Math.floor(s / 588), 0x1161 + Math.floor(s % 588 / 28), ...(tail ? [0x11a7 + tail] : []));
  }
  return raw.has(cp) ? [...raw.get(cp)].map(c => expand(c.codePointAt(0))).join('') : String.fromCodePoint(cp);
};
const decomposition = Object.fromEntries([...raw.keys()].map(cp => [String.fromCodePoint(cp), expand(cp)]));
for (const line of inputs['CaseFolding.txt'].split('\n')) {
  const [cp, status, mapping] = line.split('#')[0].trim().split(/\s*;\s*/);
  if (status === 'C' || status === 'F') fold[String.fromCodePoint(parseInt(cp, 16))] = text(mapping);
}
const data = { version: '16.0.0', algorithm: 'UAX15-revision56-NFKC/default-full-CF/NFKC', sourceHashes: hashes, decomposition, classes, composition, fold, allowedRanges };
const json = JSON.stringify(data, null, 2) + '\n';
writeFileSync('src/auth/unicode-nickname-data.json', json);
// Full official NFKC conformance vectors, independent of Node normalization.
const conformance = inputs['NormalizationTest.txt'].split('\n').filter(l => /^[0-9A-F]/.test(l)).map(l => l.split(';').slice(0, 5).map(text));
writeFileSync('tests/auth/unicode/normalization-corpus.json', JSON.stringify(conformance) + '\n');
const template = readFileSync('tests/auth/unicode/migration-007.template.sql', 'utf8');
assert.equal(template.split('@@DATA@@').length, 2);
const sql = template.replace('@@DATA@@', json.trim().replaceAll("'", "''"));
writeFileSync('supabase/migrations/202610070007_pinned_nickname_canonicalization.sql', sql);
const manifestPath = 'tests/auth/migration-hashes.json', manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
manifest['202610070007_pinned_nickname_canonicalization.sql'] = createHash('sha256').update(sql.replace(/\r\n/g, '\n')).digest('hex');
writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
console.log(JSON.stringify({ version: data.version, decompositions: Object.keys(decomposition).length, classes: Object.keys(classes).length, compositions: Object.keys(composition).length, folds: Object.keys(fold).length, ranges: allowedRanges.length, conformanceVectors: conformance.length, dataSha256: createHash('sha256').update(json).digest('hex') }));
