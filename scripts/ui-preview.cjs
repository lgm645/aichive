// Read-only, synthetic presentation preview. No app routes, auth provider or database.
// Run: node scripts/ui-preview.cjs; open http://127.0.0.1:4177/notices/all
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const vm = require('node:vm');
const ts = require('typescript');
const React = require('react');
const jsx = require('react/jsx-runtime');
const { renderToStaticMarkup: render } = require('react-dom/server');
const root = path.resolve(__dirname, '..');
// Optional local font comparison asset; never shipped or read by the app.
const compareIndex = process.argv.indexOf('--compare-pretendard');
const compareFont = compareIndex >= 0 ? process.argv[compareIndex + 1] : null;
const file = relative => path.join(root, relative).replaceAll('\\', '/');
const element = (type, props, ...children) => React.createElement(type, props, ...children);
const source = { source_id: 'demo-campus', display_name: '경북대학교 학사공지', public_url: 'https://example.edu', description: '합성 검토용 출처', category: '학사', state: 'active' };
const titles = ['2026학년도 2학기 장학금 신청 안내 및 제출 서류 확인', '수강 변경 기간과 전공 수업 신청 방법 안내', '교내 비교과 프로그램 참여 학생 모집 안내', '모바일에서 긴 제목을 읽는 상황을 확인하기 위한 대학생 진로 탐색 프로그램 신청 및 운영 일정 안내'];
const notices = titles.map((title, index) => ({ notice_id: `demo:${index}`, source, title, category: index === 0 ? '장학' : '학사', published_at: index === 2 ? null : '2026-10-27T01:00:00Z', first_seen_at: '2026-10-27T02:00:00Z', display_at: '2026-10-27T02:00:00Z', has_attachment: index === 0, is_fixed: index === 0, url: 'https://example.edu/notice' }));
const author = { nickname: '검토용 학생', cohort: 2024, withdrawn: false };
const question = { question_id: 'demo', title: '장학금 신청 시 재학 증명서는 언제 발급받아야 하나요?', body: '이번 학기 장학금 신청을 준비하고 있습니다.\n공고에 적힌 서류 발급 기간을 어떻게 확인하면 좋을까요? 경험이 있다면 알려주세요.', category: 'scholarships', author, created_at: '2026-10-27T02:00:00Z', edited_at: null, revision_id: 'demo-question-r1', revision_number: 1, answer_count: 1, has_replies: true };
const answer = { answer_id: 'demo-answer', question_id: 'demo', body: '신청하려는 장학금의 공고에서 서류 발급 기간을 먼저 확인해 보세요.\n저는 작년 신청 때 안내에 적힌 기간에 맞춰 발급받았습니다. 장학금마다 기준이 다를 수 있어 담당 부서에 확인하는 것이 좋습니다.', answer_type: 'experience', experience_period: '2025년 2학기', source_description: null, has_evidence: false, author: { ...author, nickname: '답변 검토자', cohort: 2023 }, created_at: '2026-10-27T03:00:00Z', revision_id: 'demo-answer-r1', revision_number: 1, edited_at: null, helpful_count: 3, not_helpful_count: 0, my_helpfulness: null, helpfulness_token: null, currentness: { valid_count: 2, changed_count: 1, inaccurate_count: 0, valid_latest_at: '2026-10-27T04:00:00Z', changed_latest_at: '2026-10-27T05:00:00Z', inaccurate_latest_at: null, first_changed_report_at: '2026-10-27T05:00:00Z', last_changed_report_at: '2026-10-27T05:00:00Z' } };

async function page(url) {
  const role = ['guest', 'member', 'questioner', 'answerer', 'admin', 'denied'].includes(url.searchParams.get('role')) ? url.searchParams.get('role') : 'guest';
  const access = role === 'guest' ? 'guest' : 'eligible';
  const stress = url.searchParams.get('stress') === 'long';
  const sampleNotices = stress ? [...notices, { ...notices[0], notice_id: 'demo:long', title: '한국어어절이매우길고띄어쓰기가없는공지제목에대한줄넘김검증과ABC1234567890'.repeat(3), url: null }] : notices;
  const sampleQuestion = stress ? { ...question, title: '2026학년도 장학금 신청·증빙 서류(학생증/재학증명서)와 AI 전공 수강 신청 Q&A', body: question.body + '\n\n공백 없는 주소: https://example.edu/notice/' + 'LongIdentifier0123456789'.repeat(8) + '\n\n사용자가 넣은 줄바꿈은 유지합니다.\n두 번째 줄입니다.' } : question;
  const cache = new Map(), css = new Map();
  const client = { rpc: async () => ({ data: role === 'admin', error: null }) };
  const management = { expected_grant_version: 'synthetic', expected_actor_version: 'synthetic', expected_target_version: 'synthetic' };
  const stubs = new Map();
  const stub = (relative, value) => stubs.set(file(relative), value);
  const denied = () => { throw new Error('synthetic access denied'); };
  stub('src/app/draft-scope', { accountDraftScope: async () => 'account:synthetic' });
  stub('src/timetable/live-catalog', { defaultTimetableSemester: () => ({ year: 2026, term: '2' }) });
  stub('src/ui/resilient-form', { ResilientForm: ({ children, confirmation, successMessage, refreshOnSuccess, pendingMessage, errorTitle, ...props }) => element('form', props, children) });
  stub('src/app/auth/context', { pageAuth: async () => client, authConfigured: () => true });
  stub('src/auth/account', { requireAccount: async () => { if (role === 'guest') return denied(); return { account_id: 'synthetic', lifecycle: 'active', member_verification: 'verified', verified_cohort: 2024 }; }, ownProfile: async () => ({ nickname: author.nickname }), publicIdentity: () => author });
  stub('src/app/notices/context', { noticePageContext: async () => ({ client, state: role === 'guest' ? 'guest' : 'active' }) });
  const feed = async (_client, filters = {}) => { const matched = sampleNotices.filter(n => (!filters.q || n.title.includes(filters.q)) && (!filters.category || n.category.includes(filters.category))); return { notices: matched, page: 1, page_size: 50, has_more: false, has_subscriptions: true }; };
  stub('src/notices/read', { publicFeed: feed, listSources: async () => ({ sources: [source], page: 1, has_more: false }), noticeDetail: async () => notices[0], sourceDetail: async () => source });
  stub('src/notices/feed', { myFeed: feed });
  stub('src/notices/subscriptions', { myCatalog: async () => ({ sources: [{ ...source, subscribed: true }], page: 1, has_more: false }), mySource: async () => ({ ...source, subscribed: true }) });
  // The component receives a fixture health map; actual pure status formatting still runs.
  const health = load('src/notices/collection-health.ts');
  stub('src/notices/collection-health', { ...health, collectionHealth: async () => new Map([[source.source_id, { source_id: source.source_id, status: 'success', last_success_at: new Date().toISOString(), last_attempt_at: new Date().toISOString() }]]) });
  stub('src/app/qna/context', { qnaPageContext: async () => ({ client, access }) });
  const sampleQuestions = [
    { ...sampleQuestion, is_mine: false, excerpt: '장학금 공고의 제출 서류와 발급 기간을 확인하는 방법이 궁금합니다.' },
    { ...question, question_id: 'demo-course', title: '파이썬을 처음 배워도 전공 수업을 따라갈 수 있나요?', category: 'courses', is_mine: false, answer_count: 3, excerpt: '입학 전에 어느 정도까지 준비하면 좋을지 먼저 수업을 들은 분들의 경험이 궁금해요.' },
    { ...question, question_id: 'demo-wait', title: '팀 프로젝트를 할 수 있는 교내 공간이 있나요?', category: 'campus', is_mine: false, answer_count: 0, excerpt: '노트북을 쓰면서 회의할 공간을 찾고 있어요. 예약 방법도 함께 알고 싶어요.' },
  ];
  stub('src/qna/read', { qnaRPC: async () => ({}), listQuestions: async (_client, filters = {}) => ({ questions: sampleQuestions.filter(q => (!filters.q || (q.title + q.excerpt).includes(filters.q)) && (!filters.category || q.category === filters.category)), page: 1, has_more: false }), questionDetail: async () => ({ question: { ...sampleQuestion, is_mine: role === 'questioner' }, answers: [{ ...answer, is_mine: role === 'answerer' }], accepted_answer: null, acceptance_token: null, sort: 'newest', has_more: false, page: 1, page_size: 20 }) });
  stub('src/platform/notices/collector-config', { manualRefreshAvailable: () => false });
  stub('src/qna/write', { qnaLimits: async () => ({ title_max: 200, body_max: 10000 }) });
  stub('src/qna/currentness', { myCurrentness: async () => ({ 'demo-answer': { revision_id: answer.revision_id, value: null, token: null } }) });
  stub('src/qna/moderation', { reportingAccess: async () => ({ can_report: role !== 'guest', is_moderator: role === 'admin' }), moderationQueue: async () => ({ cases: [{ case_id: 'demo-case', target_kind: 'answer', status: 'pending', submitted_at: '2026-10-27T02:00:00Z', submission_count: 1, pending_hide_id: null }], reconsiderations: [], page: 1, limit: 20, management }) });
  stub('src/admin/audit', { operatorAudit: async () => role === 'admin' ? { events: [], page: 1 } : denied() });
  stub('src/auth/verification', { reviewerApplications: async () => role === 'admin' ? [{ application_id: 'demo-application', nickname: '합성 신청자', eligibility: 'incoming_student', submitted_at: '2026-10-27T02:00:00Z' }] : denied() });
  stub('src/admin/sanctions', { sanctionAccess: async () => role === 'admin' ? { grant_version: 'demo', restriction_version: 'demo' } : denied(), sanctionQueue: async () => ({ referrals: [{ referral_id: 'demo-referral' }], appeals: [], page: 1 }) });
  stub('src/app/notices/pending-form', { PendingForm: ({ children, label }) => element('form', { method: 'post', action: '/synthetic-write-disabled', 'aria-label': label }, children) });

  function load(relative) {
    let absolute = path.isAbsolute(relative) ? relative.replaceAll('\\', '/') : file(relative);
    const key = absolute.replace(/\.(tsx?|css)$/, '');
    if (stubs.has(key)) return stubs.get(key);
    if (cache.has(absolute)) return cache.get(absolute);
    if (!fs.existsSync(absolute)) absolute += fs.existsSync(absolute + '.tsx') ? '.tsx' : '.ts';
    if (!absolute.startsWith(file('src/') )) throw Error('Preview module outside src');
    // No provider, filesystem, network, persistence or mutation handlers can be imported.
    const allowed = absolute.includes('/src/app/') || absolute.includes('/src/ui/') || /\/src\/(auth|qna|notices)\/(public|navigation|validation|collection-health|sanctions)\.ts$/.test(absolute);
    if (!allowed || /\/(route|actions)\.(tsx?|js)$/.test(absolute)) throw Error('Unstubbed service: ' + absolute);
    const exports = {}; cache.set(absolute, exports);
    const code = ts.transpileModule(fs.readFileSync(absolute, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText;
    vm.runInNewContext(code, { exports, URL, URLSearchParams, require(name) {
      if (name === 'react/jsx-runtime') return jsx;
      if (name === 'react') return React;
      if (name === 'node:crypto' && absolute.endsWith('/qna/comment-thread.tsx')) return { randomUUID: () => '11111111-1111-4111-8111-111111111111' };
      if (name === 'next/link') return { __esModule: true, default: ({ children, prefetch, ...props }) => element('a', props, children) };
      if (name === 'next/navigation') return { usePathname: () => url.pathname, useRouter: () => ({ refresh: () => { throw Error('Preview mutations disabled'); } }), notFound: () => { throw Error('Preview not found'); } };
      if (!name.startsWith('.')) throw Error('Unsupported preview dependency: ' + name);
      const resolved = path.resolve(path.dirname(absolute), name).replaceAll('\\', '/');
      if (name.endsWith('.module.css')) {
        const prefix = path.relative(root, resolved).replace(/[^a-zA-Z0-9]/g, '_') + '_';
        css.set(resolved, fs.readFileSync(resolved, 'utf8').replace(/\.([a-zA-Z_][\w-]*)/g, (_, name) => '.' + prefix + name));
        return { __esModule: true, default: new Proxy({}, { get: (_, name) => prefix + name }) };
      }
      return load(resolved);
    } }, { filename: absolute });
    return exports;
  }

  let content;
  const query = Object.fromEntries(url.searchParams);
  if (['/login', '/signup', '/forgot-password'].includes(url.pathname)) {
    content = await load(`src/app/(auth)${url.pathname}/page.tsx`).default({ searchParams: Promise.resolve(query) });
  } else if (['/preview/not-found', '/preview/error', '/preview/loading'].includes(url.pathname)) {
    content = element(load(`src/app/${url.pathname.slice('/preview/'.length)}.tsx`).default, { reset() {} });
  } else if (url.pathname.startsWith('/qna/moderation')) {
    const body = await load('src/app/qna/moderation/page.tsx').default({ searchParams: Promise.resolve(query) });
    content = await load('src/app/qna/layout.tsx').default({ children: body });
  } else if (url.pathname === '/qna' || url.pathname === '/qna/new') {
    const body = await load(url.pathname === '/qna/new' ? 'src/app/qna/new/page.tsx' : 'src/app/qna/page.tsx').default({ searchParams: Promise.resolve(query) });
    content = await load('src/app/qna/layout.tsx').default({ children: body });
  } else if (url.pathname.startsWith('/qna')) {
    const body = await load('src/app/qna/[id]/page.tsx').default({ params: Promise.resolve({ id: 'demo' }), searchParams: Promise.resolve(query) });
    content = await load('src/app/qna/layout.tsx').default({ children: body });
  } else if (url.pathname.startsWith('/account/verification/reviewer')) {
    content = await load('src/app/account/verification/reviewer/page.tsx').default({ searchParams: Promise.resolve(query) });
  } else if (url.pathname.startsWith('/account/admin')) {
    content = await load('src/app/account/admin/page.tsx').default({ searchParams: Promise.resolve(query) });
  } else if (url.pathname.startsWith('/admin/account-sanctions')) {
    content = await load('src/app/admin/account-sanctions/page.tsx').default({ searchParams: Promise.resolve(query) });
  } else if (url.pathname.startsWith('/account')) {
    content = await load('src/app/account/profile/page.tsx').default({ searchParams: Promise.resolve(query) });
  } else if (url.pathname.startsWith('/notices/sources/')) {
    const body = await load('src/app/notices/sources/[id]/page.tsx').default({ params: Promise.resolve({ id: source.source_id }), searchParams: Promise.resolve(query) });
    content = element(load('src/app/notices/layout.tsx').default, { children: body });
  } else if (url.pathname === '/notices/sources') {
    const body = await load('src/app/notices/sources/page.tsx').default({ searchParams: Promise.resolve(query) });
    content = element(load('src/app/notices/layout.tsx').default, { children: body });
  } else if (url.pathname.startsWith('/notices/detail/')) {
    const body = await load('src/app/notices/detail/[id]/page.tsx').default({ params: Promise.resolve({ id: 'demo:0' }) });
    content = element(load('src/app/notices/layout.tsx').default, { children: body });
  } else {
    const body = await load('src/app/notices/feed-view.tsx').FeedView({ personal: url.pathname === '/notices', searchParams: Promise.resolve(query) });
    content = element(load('src/app/notices/layout.tsx').default, { children: body });
  }
  const header = element(load('src/app/auth/entry.tsx').AccountEntry);
  const markup = render(element(React.Fragment, null, header, content));
  const fontCss = '@font-face{font-family:"SUIT Variable";font-style:normal;font-weight:100 900;font-display:swap;src:url("/fonts/SUIT-Variable.woff2") format("woff2");}' + (compareFont ? '@font-face{font-family:"Pretendard Variable";font-style:normal;font-weight:45 920;font-display:swap;src:url("/fonts/compare-pretendard.woff2") format("woff2");}' : '');
  const toolbar = '<aside class="qa-tools"><strong>합성 데이터 검토 · 저장 불가</strong> · ' + ['/notices/all', '/qna/demo?role=questioner', '/qna/demo?role=answerer', '/qna/demo?role=guest', '/account/profile?role=admin', '/account/admin?role=admin', '/account/verification/reviewer?role=admin', '/qna/moderation?role=admin', '/admin/account-sanctions?role=admin', '/account/admin?role=denied'].map((href, i) => `<a href="${href}">${['공지', '질문자', '답변자', '비회원', '내 계정', '관리자', '인증 심사', '신고 검토', '경고·제한', '권한 없음'][i]}</a>`).join(' ') + '</aside>';
  let globalCss = fs.readFileSync(file('src/app/globals.css'), 'utf8').replace('@media (prefers-color-scheme: dark)', url.searchParams.get('theme') === 'dark' ? '@media all' : '@media (prefers-color-scheme: dark)');
  if (url.searchParams.get('font') === 'pretendard' && compareFont) globalCss += 'body{--font-ko-sans:"Pretendard Variable";}';
  if (url.searchParams.get('font') === 'fallback') globalCss += 'body{--font-ko-sans:"Unavailable UI Face";}';
  if (url.searchParams.get('scale') === '200') globalCss += 'html{font-size:max(200%,32px);}';
  if (url.searchParams.get('stress') === 'spacing') globalCss += '*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}p{margin-bottom:2em!important}';
  return '<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>AICHIVE · 합성 UI 검토</title><style>' + fontCss + globalCss + [...css.values()].join('\n') + '.qa-tools{padding:12px 16px;border-top:1px solid var(--control-border);font-size:13px;max-width:1120px;margin:32px auto;color:var(--muted)}.qa-tools a{display:inline-flex;min-height:44px;align-items:center;margin-right:16px;color:var(--accent)}</style></head><body><a class="skipLink" href="#main-content">본문으로 바로가기</a>' + markup + toolbar + '</body></html>';
}

http.createServer(async (req, res) => {
  if (!['127.0.0.1:4177', 'localhost:4177'].includes(req.headers.host)) { res.writeHead(403).end(); return; }
  if (req.method !== 'GET') { res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' }).end('합성 검토 화면은 저장하지 않습니다. 뒤로 이동해 주세요.'); return; }
  try {
    const url = new URL(req.url, 'http://127.0.0.1:4177');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; font-src 'self'; img-src 'self' data:; form-action 'self'; frame-src 'self'; base-uri 'none'");
    if (url.pathname === '/preview/frame') {
      const width = [320, 390, 1280].includes(Number(url.searchParams.get('width'))) ? Number(url.searchParams.get('width')) : 390;
      const target = new URL(url.searchParams.get('path') || '/signup', 'http://127.0.0.1:4177');
      if (target.origin !== 'http://127.0.0.1:4177' || target.pathname.startsWith('/preview/frame')) { res.writeHead(400).end(); return; }
      const src = (target.pathname + target.search).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.end(`<!doctype html><html lang="ko"><meta charset="utf-8"><title>${width}px 합성 화면 검증</title><style>body{margin:0;font:16px sans-serif}p{margin:8px;text-align:center}iframe{display:block;border:0;border-inline:1px solid;margin:auto;width:${width}px;height:900px;box-sizing:content-box}</style><p>${width}px · 실제 계정·데이터와 분리된 화면 검증</p><iframe title="${width}px 합성 화면" src="${src}"></iframe></html>`);
      return;
    }
    if (url.pathname === '/fonts/SUIT-Variable.woff2') { res.setHeader('Content-Type', 'font/woff2'); res.end(fs.readFileSync(file('src/app/fonts/SUIT-Variable.woff2'))); return; }
    if (url.pathname === '/fonts/compare-pretendard.woff2' && compareFont) { res.setHeader('Content-Type', 'font/woff2'); res.end(fs.readFileSync(compareFont)); return; }
    res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.end(await page(url));
  } catch (error) { res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' }).end(String(error)); }
}).listen(4177, '127.0.0.1', () => console.log('Synthetic read-only UI preview: http://127.0.0.1:4177/notices/all'));
