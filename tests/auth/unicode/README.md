# Pinned nickname Unicode 16 data

Scope: nickname NFKC + full default C/F folding + NFKC and L/N validation only. Sources are the complete official Unicode 16.0.0 UCD files; SHA-256 hashes are pinned in generate.mjs and the generated data. No example denylist or runtime/PostgreSQL built-in normalizer participates.

Algorithm: [Unicode 16 UAX #15 revision 56](https://www.unicode.org/reports/tr15/tr15-56.html), full recursive compatibility decomposition, stable combining-class ordering, canonical composition with exclusions and algorithmic Hangul.

Download UnicodeData.txt, DerivedNormalizationProps.txt, CaseFolding.txt and NormalizationTest.txt from https://www.unicode.org/Public/16.0.0/ucd/ into a temporary directory. Run node tests/auth/unicode/generate.mjs <directory>. Generation is deterministic, verifies every input hash, writes the app data, full official conformance corpus, SQL 007 from the readable template and only the new migration checksum. CI uses the committed offline data/corpus and checks SQL/data/template equality; no network or regeneration of pushed migrations. Generated artifacts remain independently reviewable JSON/SQL; source hashes bind their provenance.

Option B preserves authenticated JWT/RLS ownership and a single atomic raw-nickname RPC. DB recomputes display/key from the same versioned data as the app; no client key exists. No new service/admin profile operation is required. Option A would require a new privileged identity-write boundary plus a separate trusted existing-data rekey operation. Full pinned DB semantics allow the existing transition and every direct JWT write to use the same authority. Migration locks both profile/claim tables, detects active/reserved canonical collisions, aborts before row updates on conflict, and leaves IDs, names, states and grants unchanged on rollback. No automatic conflict resolution.

Runtime upgrades require an explicit fixture/pin update: CI checks exact Node 24.11.1/Unicode 16.0 as well as full Unicode normalization conformance and Node agreement. The security algorithm itself uses pinned data, not runtime Unicode versions.

UNICODE LICENSE V3

COPYRIGHT AND PERMISSION NOTICE

Copyright © 1991-2026 Unicode, Inc.

NOTICE TO USER: Carefully read the following legal agreement. BY
DOWNLOADING, INSTALLING, COPYING OR OTHERWISE USING DATA FILES, AND/OR
SOFTWARE, YOU UNEQUIVOCALLY ACCEPT, AND AGREE TO BE BOUND BY, ALL OF THE
TERMS AND CONDITIONS OF THIS AGREEMENT. IF YOU DO NOT AGREE, DO NOT
DOWNLOAD, INSTALL, COPY, DISTRIBUTE OR USE THE DATA FILES OR SOFTWARE.

Permission is hereby granted, free of charge, to any person obtaining a
copy of data files and any associated documentation (the "Data Files") or
software and any associated documentation (the "Software") to deal in the
Data Files or Software without restriction, including without limitation
the rights to use, copy, modify, merge, publish, distribute, and/or sell
copies of the Data Files or Software, and to permit persons to whom the
Data Files or Software are furnished to do so, provided that either (a)
this copyright and permission notice appear with all copies of the Data
Files or Software, or (b) this copyright and permission notice appear in
associated Documentation.

THE DATA FILES AND SOFTWARE ARE PROVIDED "AS IS", WITHOUT WARRANTY OF ANY
KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT OF
THIRD PARTY RIGHTS.

IN NO EVENT SHALL THE COPYRIGHT HOLDER OR HOLDERS INCLUDED IN THIS NOTICE
BE LIABLE FOR ANY CLAIM, OR ANY SPECIAL INDIRECT OR CONSEQUENTIAL DAMAGES,
OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS,
WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION,
ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THE DATA
FILES OR SOFTWARE.

Except as contained in this notice, the name of a copyright holder shall
not be used in advertising or otherwise to promote the sale, use or other
dealings in these Data Files or Software without prior written
authorization of the copyright holder.
