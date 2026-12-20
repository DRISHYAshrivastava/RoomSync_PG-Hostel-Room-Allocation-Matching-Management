# This round
- Messaging/notifications audit: implemented; added Call Manager / Call Owner buttons (My Stay page, Managers panel).
- Profile photo (upload/change/remove) for owner, manager, resident: `/owner/profile`, `/manager/profile`, `/tenant/profile`; shown in headers, messages, managers list, resident profile. Stored in IndexedDB (per-browser), key on `Account.avatarRef`; op `updateProfile` (own account only).
- Smart roommate allocation: `src/lib/allocationEngine.ts` + new `AllocationPanel` (all roommates scored, budget/room-size fit, gender blocker, best-fit plan, factor bars). Rule-based, not external AI. `allocateBed` now uses property rent.
- Typography/spacing in `globals.css` (theme colours unchanged).
- Tests: `npx tsx --test tests/*.test.ts` -> 81 pass (added allocation + profile). NOT run: npm install, lint, next build, full tsc, browser check.

# Prompt 5 (complaints, technicians, anonymous reviews)
- Lifecycle: submitted(open) → seen → assigned (technician) → visit-scheduled → in-progress → resolved (resolution submitted) → confirmed (resident) → closed; resident may reopen. Rules in `updateComplaint` / `STAFF_NEXT` (`src/lib/complaints.ts`). Every step adds a timeline entry and notifies the other roles.
- Technician directory (`TechnicianDirectory`), assign + visit date/time, technician copy kept on the complaint so the resident sees who is coming (with tel: link).
- One compact `ComplaintBoard` for resident, manager, owner (search, status tabs, group by property / resident, room/bed, priority bar, 8-step bar, timeline, role actions). Also used in the property workspace Complaints tab.
- Admin "Complaint Monitor" page and sidebar item removed.
- Reviews: resident chooses anonymous/named; anonymous reviews are redacted in the store view for everyone but the author (no name, id, avatar, room, bed); no op lets owners change it; averages from real records (`src/lib/reviews.ts`); per-property review cards in owner view and workspace tab.
- Tests: `tests/complaints.test.ts` (6). Total 87 pass via `tsx --test`. Not run: lint, full tsc, next build, browser.

# Stage 1: compare (up to 5)
- Labelled "Add to compare" button with n/5 counter on cards and the property page; floating compare tray; Add-property picker on the compare page.
- New compare page: ranking cards, sort (most suitable / most criteria won / lowest rent / closest / best rated / most beds), differences-only toggle, best-value highlighting, unique-amenity chips. Logic in `src/lib/compare.ts`, tests in `tests/compare.test.ts`.

# Stage 2: staff details
- `/owner/staff` and `/manager/staff` (sidebar "Staff Details") plus a Staff panel on both dashboards. Add, edit name / number / skill, availability, remove (removed staff are hidden, complaint history keeps the name; blocked while on an open complaint). No ID-document requests. Tests: `tests/staff.test.ts`.

# Left panel reorganised (all four portals)
- One shared component (components/nav/SidebarNav.tsx): related options under a heading, a line between groups, groups fold away smoothly, the group you are in stays open, a collapsed group shows its waiting count.
- Phone menu slides in and out (components/nav/MobileDrawer.tsx); pages fade in softly. Reduced-motion users get no animation.
- No option removed or renamed. Added Previous PGs to the tenant My PG panel.
