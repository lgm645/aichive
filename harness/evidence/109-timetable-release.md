# Timetable release evidence

- subject_commit: f9dedfd9a2289d6d191c469bfd222a43f6ca8d93
- environment: Read-only GitHub, existing Vercel AICHIVE project and aichive-demo metadata; notice_all excluded
- check: Release target, reviewed heads, current main and migration preflight
- result: PASS
- observed: Both PRs are open/mergeable and their exact heads match the reviewed commits. PR #106 quality/Vercel checks passed; #108 exact-head quality CI completed successfully at run42150026070. Remote main and the current READY production deployment match ca0360f4dffbc04c8843b0e382da0b47f2ab6610. The verified operating alias is https://aichive-eight.vercel.app. Production public configuration matches that origin and the existing AICHIVE database. Its 53 recorded migrations end at search_spacing; timetable schema and RPCs do not exist yet. Core SHA-256 is available.
- evidence: https://github.com/lgm645/aichive/actions/runs/42150026070
- limitations: This is preflight only; no release mutation has occurred. Existing security-advisor notices describe private RPC/RLS architecture and pre-existing Auth configuration; scoped new grants will be checked after migration. A first GitHub issue draft containing internal infrastructure identifiers was rejected automatically; the accepted draft removes those details.

## Hosted migration apply and pre-alignment history backup

- subject_commit: f9dedfd9a2289d6d191c469bfd222a43f6ca8d93
- result: PASS
- observed: All four canonical SQL texts passed their committed SHA-256 manifest checks and were applied to the confirmed AICHIVE database. The hosted registry has5,588 rows; ordered digest511bc0eb9c18e64be1119ce4bf6b9c78 exactly matches the reviewed file. All four private tables have RLS and no anon/authenticated raw SELECT grants. Guest named reads and authenticated private preparation are denied; the bounded public preparation and visibility-filtered public-copy reader have their intended grants. Ledger count is57.
- recovery_history: The tool generated applied versions rather than preserving file versions. Before the explicitly user-authorized four-row alignment, the exact records are: 20261106023952 / 20261105060757_timetable →20261105060757 / timetable; 20261106051009 / 20261106024420_named_timetables →20261106024420 / named_timetables; 20261106051025 / 20261106025530_qna_timetable_snapshots →20261106025530 / qna_timetable_snapshots; 20261106051311 / 20261106030500_catalog_attachment_validation →20261106030500 / catalog_attachment_validation.
- limitations: First history-alignment attempt was rejected before execution; user later explicitly authorized only these four records after explanation. A second migration confirmation expired without applying; retry succeeded. The fourth migration was initially rejected as unreviewed; exact PR inclusion, successful CI and byte/hash identity were proved before its successful re-review. No production fixture/user content was created. History alignment, web merge and rollout remain pending.

## Authorized history alignment and source merge

- subject_commit: f9dedfd9a2289d6d191c469bfd222a43f6ca8d93; resulting feature main82773cf2d3824c5a478f15fcda55f76cdb2bca8e
- result: PASS
- observed: User explicitly approved aligning only the four new installation-history records after the tradeoffs were explained. One atomic block matched all four original version/name pairs, rejected destination collisions, required exactly four changed rows, and compared the unrelated53-record digest plus total57 count before/after. It succeeded, and all four canonical version/name pairs were read back. Business tables and the earlier history rows were outside the UPDATE.
- observed_merge: PR #106 merged as b592dfa93d6d0886f2659d5395f73c7db0c2e210, then #108 was retargeted to main and merged as82773cf2d3824c5a478f15fcda55f76cdb2bca8e with exact-head preconditions. The resulting main tree ae8b54bb3f7a41e69e86b658067300de0b20deb2 equals the verified f9dedfd tree. Vercel Git integration began the production build for the final main.
- security_advisors: Rechecked after migration. New scoped notices are intentional private-table RLS-without-policies and explicitly granted SECURITY DEFINER feature RPCs. Direct raw-table/private-helper access is denied; owner/current-account and question visibility checks remain in those functions. The pre-existing leaked-password-protection notice is unchanged and outside this release.
- limitations: Web build/alias/public smoke and final main CI remain pending in this checkpoint. No new production accounts, schedules, questions or credentials were created.

## Operating deployment and read-only smoke

- subject_commit: 82773cf2d3824c5a478f15fcda55f76cdb2bca8e (same source tree as verified f9dedfd)
- environment: Existing Vercel Production project and AICHIVE database; public unauthenticated requests only
- check: Exact source/deployment/alias and representative public paths
- result: PASS
- observed: Deployment dpl_GF9u3KdE4HCM7Br9kCaw7LTWy9Lz is READY Production for the exact feature-main SHA. aichive-eight.vercel.app, aichive-aaa124.vercel.app and aichive-git-main-aaa124.vercel.app are assigned. `/timetable` returns200 with title, header tab, named library,5,588 catalog count and guest-save guidance. Normal GET exact-code search returns200/one section COME0301-007. Guest private timetable API returns401/unauthenticated with private,no-store. `/qna/new` returns200 with login/member eligibility guidance.
- observed_tool_limit: The Vercel fetch helper's authenticated/share path caused an API search400 and a private-API protection401; these are retained as tool-path observations, not app acceptance. Direct public requests without share parameters proved the actual search200 and application401 boundary. No parser/runtime change was made for the tool artifact.
- rollback: Prior READY Production deployment dpl_34HU3WJnryQKC9nSX4gsQeGJiXht at ca0360f4dffbc04c8843b0e382da0b47f2ab6610 remains the application rollback point. Retain the additive schema and user records; no down-migration or data deletion is part of rollback.
- limitations: No production signed-in mutations, personal-data export, real scraping or collector/configuration changes. Full signed-in creation/save/attachment/freeze behavior is the previously recorded isolated feature evidence. Final main CI and documentation-only release PR receipt are tracked on the release PR after this evidence checkpoint.
