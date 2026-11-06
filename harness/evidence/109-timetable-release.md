# Timetable release evidence

- subject_commit: f9dedfd9a2289d6d191c469bfd222a43f6ca8d93
- environment: Read-only GitHub, existing Vercel AICHIVE project and aichive-demo metadata; notice_all excluded
- check: Release target, reviewed heads, current main and migration preflight
- result: PASS
- observed: Both PRs are open/mergeable and their exact heads match the reviewed commits. PR #106 quality/Vercel checks passed; #108 exact-head quality CI completed successfully at run42150026070. Remote main and the current READY production deployment match ca0360f4dffbc04c8843b0e382da0b47f2ab6610. The verified operating alias is https://aichive-eight.vercel.app. Production public configuration matches that origin and the existing AICHIVE database. Its 53 recorded migrations end at search_spacing; timetable schema and RPCs do not exist yet. Core SHA-256 is available.
- evidence: https://github.com/lgm645/aichive/actions/runs/42150026070
- limitations: This is preflight only; no release mutation has occurred. Existing security-advisor notices describe private RPC/RLS architecture and pre-existing Auth configuration; scoped new grants will be checked after migration. A first GitHub issue draft containing internal infrastructure identifiers was rejected automatically; the accepted draft removes those details.
