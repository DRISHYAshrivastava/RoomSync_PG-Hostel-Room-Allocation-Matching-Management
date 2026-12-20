# Platform moderation: what changed

Nothing was removed. The old one-line "Report" button is now the real report form, and the old Reports page is now the moderation queue
(reports made with the old button are still listed on that page under "Earlier quick reports").

## Reporting (tenants)
- `Report` on a listing card and on the listing page opens a form: reason category, description, optional evidence (PDF/JPG/PNG up to 5 MB). The date is recorded by the store.
- `My Reports` (tenant sidebar, `/tenant/reports`): status, the admin's questions and the closing note; the reporter can reply to an information request.
- Admins see only a protected reference (`REP-XXXXX`, `reporterRef`), never the account. Owners see neither the reporter nor the admin conversation. Evidence can be opened only by the admin.

## Admin queue (`/admin/reports`) and report page (`/admin/reports/[id]`)
- Search, status, reason and date-range filters, status counters.
- Report page: reason, description, evidence, conversation, property details, photos, rent and deposit, facilities, reviews, authorised owner contact (from the owner account), audit trail.
- Actions: mark under review, request more information, approve and close, suspend, remove (needs a confirmation tick), restore. Every action needs a reason (5+ characters; "mark under review" accepts a shorter or empty note at store level for older callers) and is saved with admin, time and note.

## Listing status
- Suspended and removed listings leave every tenant view and public discovery, refuse new enquiries, and appear in the owner's and assigned managers' layout as a banner with the status, who set it, when and why. Restore clears it.
- A resident keeps their own home page when their listing is hidden (`stayProperties`); it never appears in search.
- Nothing is hard-deleted: removal archives, restore brings the listing back.

## Admin overview and People
- Dashboard "Moderation overview": users by role, active / suspended / removed accounts, total / approved / awaiting approval / suspended / removed listings, pending reports, recent activity. All counted from real records (`src/lib/moderation.ts`).
- People page: role, status, status filter including removed accounts, reason prompt for suspend / reactivate / remove, and an audit history per account. Passwords and private documents are never shown.

## Notes
- Admins now receive removed (archived) accounts in their view so history and counts are complete; other roles are unchanged. The dashboard's existing counters exclude them as before.
- `toggleSuspend` and `removeAccount` take an optional reason; the admin screen always sends one.
- Role changes are not offered: changing a role would orphan a user's properties, residents and stays.

Tests: `tests/moderation.test.ts` (7 tests, including report -> suspend -> hidden from tenants, visible with status to the owner -> restore). Full suite: 112 pass.
