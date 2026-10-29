# Service release evidence —2026-10-29 KST

First deployed UI/security snapshot:79f840c50bc39953983ef07dc5215cf5dec9cccc (PR72). Both final PR CI and main CI passed; Vercel production status success. This is the existing AICHIVE demo alias, not a full new Production launch or hosted vault concurrency certification.

- before.jpg: actual pre-release terminal UI.
- patched-next-font.jpg: real local optimized Next16.4.3, auth deliberately unavailable; SUIT loaded.
- service-desktop.jpg and service-search-desktop.jpg: actual public alias with charcoal/SUIT shared UI and search. Chrome inherited root12/80% browser zoom; do not describe these as root16 captures.
- service-mobile.jpg: valid in-app390×844, root16 and SUIT loaded; client/scroll375 including scrollbar. Replaces the clipped external Chrome capture. Viewport overrides restored after the verification round.
- service-detail.jpg and service-qna.jpg: in-app public detail and guest Q&A navigation after exact URL/network-idle checks. No login or private operation.
- service-filter.jpg: public GET filter application with applied-source summary and no matching results; no new collection or write.
- hydrated-reset.jpg: actual isolated Next runtime after the one-line reset repair, all committed query fields cleared. Synthetic fixture imports real NoticeSearch, has one fake source and no provider/storage/DB. Browser Back/Forward values were inspected separately.

Release checking found a genuine soft-navigation reset failure: public rows and URL reset but native source select retained its old value. The focused follow-up remounts only that form by committed URL-filter identity; its final deployed result is recorded in Task71 evidence/PR release receipts. These initial-release screenshots do not prove the follow-up deployed before it occurs.

No private account, proof, vote, report, upload, administrator decision, migration, credential or notice_all operation was used as a verification fixture. Public content belongs to the actual service; runtime-check content is labeled synthetic.
