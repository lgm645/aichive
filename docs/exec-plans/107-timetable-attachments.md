# Named timetables and Q&A snapshots

[Task and acceptance](../../harness/tasks/107-timetable-attachments.md)

Preserve the existing initial timetable feature as a dependency and use a stacked branch/PR. Extend timetable records with UUID/name/update metadata while retaining existing rows and legacy public RPC behavior. New narrow RPCs list/save/delete named records; account locking serializes limits, version checks and withdrawal. Cap schedules at 20 per semester and selections at 40 sections.

Move reusable editor/search/grid components into the timetable module, exposed through its public client interface. Timetable and Q&A routes compose those components rather than importing each other's route internals. The editor accepts semester-change and saved/attach callbacks so the question composer never navigates away. Keep question text in its own form; render the editor as a sibling panel, avoiding nested forms.

Freeze on the Attach action, not on eventual question submission. The server resolves owner/version and public catalog data, validates display preferences and creates an owner-private prepared snapshot. Drafts are bounded and expire after 24 hours. They contain no credentials or account identifiers in their public payload. The Q&A creation RPC reads prepared copies through a narrow owner-derived timetable public function, inserts the question and up to three copies in the same transaction. A later original edit/deletion cannot change a prepared or published copy. Snapshot fields are user-provided timetable context, never proof of school registration.

Published copies live in immutable Q&A-owned rows. Public reads apply question_visible; private prepared snapshots never have public reads. Preserve writer eligibility, throttling, question revisions/moderation and existing image evidence behavior. The existing authorized pre-first-answer question deletion cascades to its copies; after the first answer, archive retention and hide/restore behavior remain unchanged. Browser-local appearance applies to the editor; attachment display uses its frozen appearance and no settings mutation controls.

Milestones: (1) additive named storage and owner/version tests; (2) reusable UI and named management; (3) private snapshot preparation, atomic question attachment and visibility tests; (4) composer reuse, frozen display, type/build/browser checks and review. Checkpoint after each meaningful milestone.

No production migration or live provider verification is performed. Rollback first removes new UI entry points while retaining data; existing migration files remain immutable. A failed question transaction cannot leave a partially published attachment, and prepared snapshots remain private until a successful user submission.
