# Next response lifecycle regression

Run from the repository root after `npm ci --include=dev`:

```powershell
node tests/runtime/next-response-lifecycle.mjs
```

The script builds/starts the installed production Next version on a reserved loopback port. It transpiles the actual `src/app/qna/evidence/[id]/route.ts` handler and substitutes only its four feature imports with explicit synthetic auth/delivery/validation objects. Callback registration, response handoff, error mapping and headers are the application's source, not a rewritten handler.

Four cases assert that `after(callback)` does not finish during held image preparation and executes once on normal response, denied response, deliberately failed completion, and a disconnected pre-response request. The failed-completion object intentionally retains its active marker; it is not proof of a real DB permit or provider cleanup. The printed synthetic callback error is expected in that case. The existing memory/contract tests independently cover the actual vault logic.

No Supabase/project credentials, DB, Storage, real image, account, scraping or remote endpoint is used. This is framework/handler composition evidence, not full provider/RLS/CDN concurrency recertification or proof that clients received every byte. HTTP policy B remains unchanged.

`node tests/runtime/next-response-lifecycle.mjs --serve` keeps the owned fixture server open after its four cases and prints a loopback `/search` URL. This page imports the actual NoticeSearch TSX with one synthetic source, allowing native GET → client Link reset → back/forward inspection in a real hydrated Next runtime. Ctrl+C stops only that owned server. It does not use the static preview's initial-hook substitute or any production services.

Generated files stay under ignored `tests/runtime/generated/probe-*`. The owned server exits in `finally`. Stop all owned fixture processes before removing their exact generated directories with the native shell; check that resolved paths stay under this fixture directory. Synchronous recursive deletion during Node shutdown caused a Windows abnormal-exit observation, so it is intentionally not part of the test. Generated files must be cleared before the root TypeScript/build commands, which otherwise discover their temporary Next type artifacts.
