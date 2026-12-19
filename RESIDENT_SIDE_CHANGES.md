# Resident side: what changed

Nothing was removed. Existing flows keep working. Two existing details changed on purpose (see "Behaviour notes").

## 1. Checkout
- Resident: My PG > Checkout (reason + proposed date). Cancel while pending.
- Owner or assigned manager: **Resident Requests** (new page in both sidebars, also inside the resident profile). Reject needs a reason.
- On approval: bed becomes vacant, the stay is closed (`checked-out`) and kept, the resident record is archived. Documents, payments, complaints, reviews and the account are untouched.

## 2. Roommate change
- Resident requests with a reason. Free beds are offered only if the request is allowed (not on notice, no pending checkout, no pending change) and the bed is really vacant.
- Staff approve by picking a bed that is free at that moment; a bed that was taken meanwhile is refused (no double allocation).

## 3. Enquiry detail (tenant `/tenant/requests/[id]`, owner `/owner/requests/[id]`, manager `/manager/enquiries/[id]`)
One shared record: status timeline, conversation thread, confirmed and preferred visit, owner response, rejection reason.
New statuses: `viewed` (set when staff open it), `rescheduled`, `withdrawn`.
Tenant can change preferred visit / move-in date and withdraw while the enquiry is open. Declining requires a reason.

## 4. Home
`ActiveStayCard` is first on the tenant dashboard only for a real, live stay (`activeStayOf`). Otherwise discovery. The old hard-coded journey card (fixed "Stage 3 of 4", "1 visit set") now counts real records.

## 5. Histories (`/tenant/history`)
Search History (recorded on Explore Rooms, pin/save, re-run, remove, clear keeps pinned), Enquiry History, Accommodation History (stays with payments and documents).

## 6. Privacy
Listings no longer carry the owner's private phone (`publicListing`) or occupant ids for anyone who does not own or manage the property; bed occupant ids are hidden from outsiders. The public listing page no longer has a call button; use an enquiry.

## Behaviour notes
- Enquiry notifications for the tenant now open the enquiry (`/tenant/requests/<id>`), not the list.
- "Clear search history" keeps pinned searches.
- Fixed: enquiries sent from a non-demo tenant account used the demo profile id and were refused; the signed-in account is now the identity.
- Fixed: `/owner/residents` (linked from old notifications) was a 404; it now redirects to `/owner/tenants`.

Tests: `tests/resident.test.ts` (12 tests, includes the checkout > approve > bed free > Accommodation History scenario). Full suite: 105 pass.
