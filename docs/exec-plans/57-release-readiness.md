# Notice operations and deployed MVP readiness

Contract: [Task #57](../../harness/tasks/57-release-readiness.md). Evidence owns actual observations; this plan owns sequence.

1. Read current main, Issue #55, completed run metadata and safe log lines. Compare eleven source counts with read-only aichive-demo aggregates. Check canonical IDs and first_seen ordering; do not invent a missing before-run fingerprint.
2. Confirm no queued/in-progress collection and no role sessions. Shut down only aichive_notice_collect_haksa; no notices/roles/policies deleted and no application sessions terminated. Verify NOLOGIN, then remove only the temporary repository Secret through supported access. If operator interaction is required, record it precisely and continue independent read-only work.
3. Inspect deployed anonymous source/feed/search/detail flows, guest account/Q&A gates, RSS and public refresh denial. Never follow source links merely for testing; no upstream requests are needed. Existing login sessions are not reused without identifying the test boundary.
4. Reconcile main capability snapshot and Issue #55 checkpoint with evidence, preserving all historical failures. Prepare a concrete follow-up: bounded recurring collector with explicit source-policy period, frequency, expiry, per-source health/last-success and least-privilege credentials. Keep legacy scrape.yml disabled; activation is separate.
5. Define signed-in journeys and isolated demo content prerequisites before any actual mutations. Prior 67 local groups are historical evidence, not hosted browser PASS. Timetable policy and advanced administrator work remain deferred.
6. Run pinned safe V0 checks, commit/push scoped documentation, confirm remote SHA, create reviewable PR and inspect exact-head CI. No automatic merge/deployment.

Recovery: preserve current notices and all accounts/subscriptions. Revoke temporary access without DROP OWNED or schema reset. Do not re-run a successful collector to fill missing documentation. Existing dirty checkout is retained independently.
