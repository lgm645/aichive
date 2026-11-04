# Evidence #91: Activity
See the [task contract](../tasks/91-activity.md).

- PASS: pinned Node and npm install, typecheck and harness (40 contracts, 52 fixtures).
- PASS: 17 focused tests in Windows/PGlite memory, including exact 48-hour source date priority, per-account reads, own question exclusion, write authorization, idempotent direct comments, correct recipients, visibility and leased push claims. No real endpoints or accounts were used.
- Two focused failures identified and repaired SQL alias scoping and placement of the claim's data-modifying CTE. Final focused suite passed.
- PASS: Impeccable detector on the added inbox, preferences and comment components reported no findings.
- PASS: 12 navigation regressions and final typecheck after adding the global inbox link.
- PASS: disposable Edge smoke at 390/1280 with real activity and settings client components and a fake HTTP service. Verified the small badge, expiry, opening, recheck in a second browser context, and an independent comment-push toggle. No real phone/push endpoint was used.
- PASS: PR #92 head 2262b98eab29b1fe25a1a0284d3ecba82e2d3ebb passed [CI](https://github.com/lgm645/aichive/actions/runs/41813572303) and Vercel Preview. The canonical migration filename adjustment has separate final CI.
- PASS: Vercel aaa124/aichive Production-only push variables provisioned. Only the public key can be passed to the browser. Private keys were passed by process stdin. The database stores only the worker key digest. The initial batch CLI path failed before creating variables. The supported individual environment commands succeeded.
- PASS: user-approved Production migration applied to AICHIVE project hxxlyxcgkioadpqzdgnj with reviewed SQL hash f9fb6c37d43451792a7dc0596cea2ae5839152a8586d49f76f336665ada41275. Supabase confirmation expired once with no write. The approved retry succeeded, recording version 20261104102958. Seven private tables have RLS, the answer insert trigger is enabled, the worker digest is registered, and guest inbox/raw device access is denied.
- PASS: all 52 hosted migration versions exactly match repository filenames. No production ledger edits were needed. Five focused tests passed after the filename adjustment.
- PASS: final head 25ed068e6ddce4e253a67d03bf6f739ccfab1333 passed [CI](https://github.com/lgm645/aichive/actions/runs/41814738856), 320/320 tests, harness, types and build. PR #92 merged at 2026-11-04T19:36:32+09:00 to 2fd8e93864f782df176b9cfa9b0401aad61b3711. Application and migration content match the tested PR. Issue #91 closed.
- PASS: [Vercel Production](https://vercel.com/aaa124/aichive/8FpsKkaDetwawMS3GL6E5PihXdA1) is READY on the exact main SHA with aichive-eight.vercel.app assigned.
- PASS: public notice and Q&A menus, guest inbox/login path, install manifest and service worker returned expected responses. The private reads API and cron endpoint denied unauthenticated requests. Real user data and opted-in phone delivery were not used for verification.
- This Task/Evidence update is a post-release branch receipt. It does not change the deployed application.
