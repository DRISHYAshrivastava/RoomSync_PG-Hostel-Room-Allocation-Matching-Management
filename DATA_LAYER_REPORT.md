# Data layer report (prompt 1)

## Commands run (real results)

| Command | Result |
|---|---|
| `npm install` | Passed. Added `tsx` as a dev dependency for the tests. |
| `npx tsc --noEmit` | Passed, no errors. |
| `npm test` | 39 of 39 tests passed. |
| `npm run lint` | **Not clean.** 77 problems (17 errors, 60 warnings). The same count as before this work. The errors are the existing "set state in effect" pattern used to load localStorage. They were not fixed. |
| `npm run build` | **Failed in this sandbox**, only because it cannot download Google Fonts (`Geist`). With the font import temporarily stubbed in the same project, the build passed and generated all 36 pages. The real `layout.tsx` is unchanged in the zip. It should build on a machine with internet access. |
| Browser checks (Playwright, Chromium) | 31 checks passed: migration of old saved data, all 30 pages across 4 roles load without errors, add-manager, check-out, bed selector, admin removal reason, owner blocked from removing an occupied property. |

## Features

| Feature | Status |
|---|---|
| New types and `StoreData` (Conversation, Message, Notification, DocumentRecord, Technician, CheckoutRequest, RoommateChangeRequest, ListingReport, ModerationAction, PaymentRecord, StayRecord, SearchHistoryEntry, ManagerRegistrationRequest) | Fully implemented and tested |
| Stable unique ids everywhere | Fully implemented and tested |
| Permission checks inside operations (owner, manager, resident, admin) | Fully implemented and tested |
| Read-side filtering per role (including no passwords, redacted roommates, anonymous reviews) | Fully implemented and tested |
| Non-destructive removal (resident, bed, room, property, account, manager, enquiry, review) | Fully implemented and tested |
| Occupancy derived from allocations; duplicate allocation refused; occupied room/bed/property cannot be removed | Fully implemented and tested |
| Versioned non-destructive migration | Fully implemented and tested (unit tests and in a real browser) |
| Seed data for all new collections | Fully implemented and tested |
| Operations for later phases (messaging, documents metadata, notifications, checkout, roommate change, listing reports, technicians, rent, search history, manager registration) | Implemented and unit tested. **No screens use them yet.** Those come in the later prompts. |
| Existing pages keep working on the new store | Implemented and tested for all 30 routes loading. Individual buttons not all clicked. |
| File storage in IndexedDB | Not implemented (next prompt). Only metadata and a `fileRef` slot exist. |
| Visual changes | None, apart from bed counts being read-only and a reason box for admin removal. |

## Behaviour changes to know about

- Bed counts on **My Properties** are now read-only (counted from allocations). The "+1 / -1 vacant" buttons were replaced by a **Manage beds** link.
- A bed can no longer be set to "vacant" while it has a resident. Use **Check out**, which keeps the resident's history.
- **Remove** on a property now archives it, and is refused while beds are occupied. Admin removal needs a reason and is recorded.
- Removed accounts are archived (cannot sign in) instead of deleted.
- A tenant cannot send a second open enquiry for the same property.
- Admins now see residents only as a count (names and contacts are hidden).

## Remaining

- Messaging, documents with IndexedDB, notification bell, resident profiles and the other screens (prompts 2 to 8).
- Real authentication and a backend: passwords are plain demo values and permissions run in the browser, so a user could still edit localStorage by hand.
