# Sprint 4 FE1 graphic design detail testing

The scope is `src/features/grapic-design-detail`; the separate FE2 feature is excluded. Tests use fictional data and mock network requests. Component tests exercise real dialogs and controls, page tests mock the service boundary, and service tests mock the shared API boundary. Type declarations have no runtime behavior.

| Production file                         | Tests                                                                       | Type and behaviors                                                                      | Cases in test file | Status and limitations                                                  |
| --------------------------------------- | --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | -----------------: | ----------------------------------------------------------------------- |
| components/ApproveDraftModal.tsx        | components/DesignModals.test.tsx                                            | Component: confirm, cancel, disabled state                                              |                  7 | Partial: failed API handled by page                                     |
| components/AssignDesignOfficerModal.tsx | components/DesignModals.test.tsx; pages/GraphicDesignDetailPage.test.tsx    | Component and integration: selection, assignment, load error                            |               7; 9 | Partial: search, loading and cancellation                               |
| components/AssignmentCard.tsx           | pages/GraphicDesignDetailPage.test.tsx                                      | Integration: required fields, priority and officer selection                            |                  9 | Partial: pending and failed assignment                                  |
| components/DetailField.tsx              | pages/GraphicDesignDetailPage.test.tsx; components/DraftDesignCard.test.tsx | Indirect: request and draft values                                                      |               9; 1 | Indirect: presentational wrapper                                        |
| components/DetailSection.tsx            | pages/GraphicDesignDetailPage.test.tsx                                      | Indirect: request and draft sections                                                    |                  9 | Indirect: presentational wrapper                                        |
| components/DraftDesignCard.tsx          | components/DraftDesignCard.test.tsx                                         | Component: latest draft, revision, expand and collapse history                          |                  1 | Partial: missing file and empty history variants                        |
| components/FileAttachment.tsx           | components/FileAttachment.test.tsx                                          | Component: preview, unavailable download and failed fetch                               |                  2 | Partial: successful blob download                                       |
| components/RejectDesignModal.tsx        | components/DesignModals.test.tsx; pages/GraphicDesignDetailPage.test.tsx    | Component and integration: validation, trimmed reason, cancellation and submission      |               7; 9 | Partial: pending and mutation error                                     |
| components/RequestRevisionModal.tsx     | components/DesignModals.test.tsx; pages/GraphicDesignDetailPage.test.tsx    | Component and integration: required notes, trimming, API error                          |               7; 9 | Partial: pending and successful revision                                |
| components/StatusBadge.tsx              | pages/GraphicDesignDetailPage.test.tsx                                      | Indirect: status rendered with request                                                  |                  9 | Indirect: individual variants not independently asserted                |
| components/UploadDraftModal.tsx         | components/DesignModals.test.tsx                                            | Component: required file, selected file and notes                                       |                  7 | Partial: format, size and cancellation interactions                     |
| pages/GraphicDesignDetailPage.tsx       | pages/GraphicDesignDetailPage.test.tsx                                      | Integration: load, error, assignment, rejection, requester review and role restrictions |                  9 | Partial: upload, final download, pending mutations and several failures |
| services/graphicDesignDetail.ts         | services/graphicDesignDetail.test.ts                                        | Unit: detail and history mapping, officers, mutations, validation, errors and multipart |                 10 | Partial: malformed responses and more date/status variants              |
| types/graphicDesignDetail.types.ts      | —                                                                           | Type declarations                                                                       |                  0 | Not applicable: no runtime behavior                                     |

Counts are per file and overlap across rows; do not add table rows to obtain a total. Page role tests check only frontend visibility and do not establish backend authorization. No production bug was confirmed. Headless UI animation warnings may appear and expected negative cases can log errors; neither is suppressed globally.

The initial scoped coverage run passed 26 tests and reported 71.01% statements, 65.49% branches, 76.34% functions and 73.49% lines. Subsequent tests extend that baseline. A later coverage run had one assignment test timeout while other resource-intensive validation processes were running. The prior 228-test regression baseline was not independently verified: its run did not finish and was interrupted.

Two final scoped coverage runs each passed all 29 tests in five files, with no skips. Both reported 78.87% statements, 71.69% branches, 86.02% functions and 81.92% lines. The HTML report and JSON summary were generated. The table below records per-file statement, branch and function percentages from the final report; percentages do not establish behavioral completeness.

The feature-only test run also passed 29 tests. ESLint and the TypeScript production build passed; the build used `BACKEND_BASE_URL=http://127.0.0.1:8000`. The repeated full regression run was interrupted after several minutes without a summary, so its totals and result remain unverified.

| Production file              | Statements | Branches | Functions |
| ---------------------------- | ---------: | -------: | --------: |
| ApproveDraftModal.tsx        |       100% |     100% |      100% |
| AssignDesignOfficerModal.tsx |      92.5% |   71.87% |       90% |
| AssignmentCard.tsx           |       100% |     100% |      100% |
| DetailField.tsx              |       100% |     100% |      100% |
| DetailSection.tsx            |       100% |     100% |      100% |
| DraftDesignCard.tsx          |        90% |    82.6% |    85.71% |
| FileAttachment.tsx           |        50% |   57.14% |    66.66% |
| RejectDesignModal.tsx        |     94.73% |   92.85% |      100% |
| RequestRevisionModal.tsx     |     71.42% |      70% |       75% |
| StatusBadge.tsx              |       100% |     100% |      100% |
| UploadDraftModal.tsx         |     69.56% |      50% |       80% |
| GraphicDesignDetailPage.tsx  |     72.24% |   65.82% |    74.07% |
| graphicDesignDetail.ts       |     91.86% |   72.28% |    96.15% |
| graphicDesignDetail.types.ts |        N/A |      N/A |       N/A |
