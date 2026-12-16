# RoomSync — PG / Hostel Room Allocation & Roommate Matching (prototype)

Design Thinking for Data-Driven App Development, Team 10. Front-end prototype with mock data (no backend). Demo records are saved in browser localStorage; this is not production authentication or a backend.

## Demo accounts (password for all: `123`)

| Role | Email | What to try |
|---|---|---|
| Tenant / Resident | tenant@demo.com | PG Search mode: matches, compare, roommates, enquiries. Top-bar dropdown -> **Resident** mode: My Stay, Complaints (with photos), Review & Photos |
| PG Owner | owner@demo.com | Switch between 6 properties (top bar), add property with photos, PG Managers (add/assign/remove), Complaints & Reviews, Roommate Allocation |
| PG Manager | manager@demo.com | Assigned property only: rooms filled/vacant, residents & rent (verify proof, receipt), complaints workflow, AI roommate allocation |
| Admin | admin@demo.com | Verify/remove listings, suspend/remove owners and managers, complaint monitor. Tenant personal data is hidden |

Other accounts: manager2@demo.com, manager3@demo.com, owner2@demo.com ... owner6@demo.com (all `123`).

## Run locally
```bash
npm install
npm run dev      # http://localhost:3000
```
Use Node 20 or newer. "Reset demo data" (admin sidebar) restores the original data.

## Build & deploy (Vercel, free)
1. `npm run build` locally once to confirm it passes.
2. Push the folder to a GitHub repo.
3. On vercel.com: New Project -> import the repo -> framework is detected as Next.js -> Deploy.
4. Share the generated `https://<name>.vercel.app` link.


## UI refresh notes

- Added the supplied RoomSync brand mark to the public header and role sidebars.
- Uses a fixed purple/navy dark theme across the application; no conflicting user theme toggle.
- Added consistent motion, focus states, smoother transitions, and reduced-motion support.
- Reworked the footer and removed academic/course-framework marketing copy from the public-facing experience and admin overview.
- Kept existing tenant, owner, manager, admin, matching, complaint, enquiry, and property workflows in place. The project continues to use mock data; actions are a front-end demonstration unless connected to a real backend.


## Implementation status against the Complete Development Prompts

This archive is a frontend prototype with local mock data, not a production service.

- Existing and retained: public homepage, role-based demo login, property discovery, weighted rule-based roommate matching, enquiries/visits, room and bed allocation, resident records, rent proof simulation, complaints, reviews, manager assignments, and listing/user administration.
- Updated in this pass: non-destructive storage-version migration; reset is scoped to RoomSync keys; manager property assignment now adds to existing assignments; property/account removal no longer cascades through historical resident, complaint, review and room records; fixed unified dark visual theme.
- Still partial/not implemented: secure backend authentication and server-side authorization, IndexedDB document binaries and resident document vault, shared owner/manager/resident messaging and notifications, full owner property workspace with resident profiles, checkout/roommate-change workflow, platform listing-report queue and moderation audit history, complete multi-property manager switching, and end-to-end workflow test coverage.
- Demo-only limitations: payments are simulated; localStorage is not secure authentication; no external AI model, real payment gateway, or in-app VoIP is integrated.

## New in this version
- Messaging, call buttons and notifications (Prompt 3), and the property workspace, resident profiles, registration and manager management (Prompt 4). See IMPLEMENTATION_REPORT.md. Manager self-registration: `/register/manager`.

## Validation

Run `npm install`, `npm run lint`, `npx tsc --noEmit`, and `npm run build` with Node.js 20+ in an environment with package-registry access. The supplied archive did not include `node_modules`; commands must be run after dependency installation.
