// Synthetic browser interaction fixture. All writes are local simulations, never providers/DB.
const path = require('node:path');
const fs = require('node:fs');
const http = require('node:http');
const { randomUUID } = require('node:crypto');
const compiled = require('next/dist/compiled/webpack/webpack');
if (compiled.init) compiled.init();
const webpack = compiled.webpack;
const root = path.resolve(__dirname, '..'), output = path.join(root, '.recon', 'ui115-browser');
fs.mkdirSync(output, { recursive: true });
webpack({ mode: 'development', target: 'web', devtool: false,
  entry: path.join(root, 'tests/app/fixtures/ui-journeys.tsx'),
  output: { path: output, filename: 'bundle.js' },
  resolve: { extensions: ['.ts', '.tsx', '.js', '.json'], alias: { 'next/link$': path.join(root, 'tests/app/fixtures/ui-next.tsx'), 'next/navigation$': path.join(root, 'tests/app/fixtures/ui-next.tsx') } },
  module: { rules: [{ test: /\.(tsx?|css)$/, exclude: /node_modules/, use: path.join(root, 'scripts/ui-journey-loader.cjs') }] },
}, (error, stats) => {
  if (error || stats.hasErrors()) { console.error(error?.message || stats.toString({ all: false, errors: true })); process.exitCode = 1; return; }
  let posts = 0, resultNavigations = 0, timetablePosts = 0, questionPosts = 0;
  http.createServer(async (req, res) => {
    if (!['127.0.0.1:4178', 'localhost:4178'].includes(req.headers.host)) { res.writeHead(403).end(); return; }
    const url = new URL(req.url, 'http://127.0.0.1:4178');
    res.setHeader('Cache-Control', 'no-store');
    if (req.method === 'POST') {
      if (req.headers.origin !== 'http://127.0.0.1:4178' || !['/fixture/action', '/fixture/logout', '/qna/actions', '/timetable/api'].includes(url.pathname)) { res.writeHead(403).end(); return; }
      let size = 0; for await (const chunk of req) { size += chunk.length; if (size > 1048576) { res.writeHead(413).end(); return; } }
      posts++;
      if (url.pathname === '/timetable/api') timetablePosts++;
      if (url.pathname === '/qna/actions') questionPosts++;
      if (url.pathname === '/fixture/logout') { res.writeHead(303, { Location: '/question', 'Set-Cookie': 'aichive-draft-epoch=' + randomUUID() + '; Path=/; SameSite=Lax' }).end(); return; }
      await new Promise(resolve => setTimeout(resolve, 750));
      if (url.pathname === '/timetable/api') { res.writeHead(409, { 'Content-Type': 'application/json' }).end('{"error":"conflict"}'); return; }
      const code=['nickname_taken','invalid_evidence','conflict'].includes(url.searchParams.get('code'))?url.searchParams.get('code'):'invalid_input';
      const destination = url.searchParams.has('success') ? '/fixture-done?message=profile_saved' : (url.pathname === '/qna/actions' ? '/question' : '/form') + '?message=' + code;
      if(req.headers['x-aichive-ui']==='resilient-form'){res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify({destination}));return;}
      res.writeHead(303, { Location: destination }).end(); return;
    }
    if (req.method !== 'GET') { res.writeHead(405).end(); return; }
    if (url.pathname === '/fixture-count') { res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ posts, resultNavigations, timetablePosts, questionPosts })); return; }
    if (url.pathname === '/fixture-empty') { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end('<!doctype html><title>합성 세션 응답 대기</title>'); return; }
    if (url.pathname === '/fixture-narrow') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end('<!doctype html><html lang="ko"><title>320px 합성 검증</title><iframe title="320px 파일 입력" src="/field-errors" style="border:0;width:320px;height:680px"></iframe></html>');
      return;
    }
    if (url.pathname === '/bundle.js') { res.writeHead(200, { 'Content-Type': 'text/javascript' }); fs.createReadStream(path.join(output, 'bundle.js')).pipe(res); return; }
    if (url.pathname === '/font.woff2') { res.writeHead(200, { 'Content-Type': 'font/woff2' }); fs.createReadStream(path.join(root, 'src/app/fonts/SUIT-Variable.woff2')).pipe(res); return; }
    if (url.pathname === '/fixture-done') {
      resultNavigations++;
      await new Promise(resolve => setTimeout(resolve, 3500));
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end('<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>AICHIVE 격리 UI 검토</title><style>@font-face{font-family:SUIT;src:url(/font.woff2)}body{--font-ko-sans:SUIT}nav a{display:inline-flex;min-height:44px;align-items:center}textarea{display:block;width:100%;min-height:100px}.wrap label{display:block;margin:1rem 0}</style></head><body><div id="root"></div><script src="/bundle.js"></script></body></html>');
  }).listen(4178, '127.0.0.1', () => console.log('Synthetic UI ready at http://127.0.0.1:4178; stop with Ctrl+C.'));
});

