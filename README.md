# RoomSync — PG / Hostel Room Allocation & Roommate Matching (prototype)

Design Thinking for Data-Driven App Development, Team 10. Front-end prototype with mock data (no backend). Demo records are saved in browser localStorage; this is not production authentication or a backend.

## Demo accounts (password for all: `123`)

| Role | Email | What to try |
|---|---|---|
| Tenant / Resident | tenant@roomsync.com | PG Search mode: matches, compare, roommates, enquiries. Top-bar dropdown -> **Resident** mode: My Stay, Complaints (with photos), Review & Photos |
| PG Owner | owner@roomsync.com | Switch between 6 properties (top bar), add property with photos, PG Managers (add/assign/remove), Complaints & Reviews, Roommate Allocation |
| PG Manager | manager@roomsync.com | Assigned property only: rooms filled/vacant, residents & rent (verify proof, receipt), complaints workflow, AI roommate allocation |
| Admin | admin@roomsync.com | Verify/remove listings, suspend/remove owners and managers, complaint monitor. Tenant personal data is hidden |

## Running it (fast mode for demos and the viva)

```bash
npm install
npm run demo      # builds once, then starts the fast production server
```
Open http://localhost:3000. `npm run dev` also works but compiles every page the first time you open it, so clicks feel slow. The fonts ship with the app, so no internet is needed.

## Mess and food

- **Hostel side** (owner and manager, *Mess & Menu* in the sidebar): choose "Mess provided" or "No food provided", the food type (pure veg, veg and non-veg, non-veg), meals served, monthly charge, and upload or update the weekly menu. Residents are notified when the menu changes. Owners are also asked about food when they list a new property.
- **Tenant side** (shown in orange): a *Mess & Food* block on the dashboard, a *Mess & Food* explorer in the sidebar with veg / non-veg / no-mess filters, a food badge on every property card, and a *Mess & Food* section on each property page with the weekly menu and resident reviews.
- **Residents** can rate taste, hygiene and quantity for the PG they live in (one review each, editable). Reviews are public, showing first name and initial only.

## Bed allocation (offer, then tenant confirmation)

1. Owner or manager opens **Bed Allocation**, finds the tenant by email, and sees every vacant bed ranked by fit with the tenant's saved lifestyle and the current roommates.
2. They pick a bed and confirm the details (rent, deposit, check-in, stay length). The bed is **held** for 3 days; nobody else can take it.
3. The tenant sees it under **Bed Offers** (with a dashboard banner and a notification) and either confirms or declines.
4. Only when the tenant confirms is the bed allocated. It then appears under **Staying at PG**, and the owner and manager are notified. Declined, withdrawn or expired offers free the bed again.

A tenant can stay at several properties at once (even with the same owner), but in one bed per property. With more than one stay, the resident area has a switcher to choose which property to view.

Quick demo: log in as Owner, open *Bed Allocation*, find `tenant@roomsync.com`, pick a bed at a property other than Green Nest PG, send the offer; then log in as Tenant and confirm it.

## Login and sign-up

- **Login** (`/login`): choose one of four blocks (Tenant / Resident, Manager, Owner, Admin), then enter email and password. The account must match the chosen block, otherwise a clear message tells you which block to pick.
- **Create account** (`/register`): choose Tenant, Manager or Owner. Admin accounts are not self-service.
  - **Owner**: creates the account straight away and signs in; the owner then adds properties.
  - **Tenant**: creates the account, then continues to the match quiz.
  - **Manager**: must enter the **owner's email** (the owner needs an existing account) and choose a password. The request goes to that owner, who approves it and assigns properties under *PG Managers*. The manager cannot log in until then.
  - An owner can also create a manager directly (login email + password) under *PG Managers*.
- Passwords are stored in plain text in localStorage. This is a prototype, not production authentication.

Other accounts: manager2@roomsync.com, manager3@roomsync.com, owner2@roomsync.com ... owner6@roomsync.com (all `123`).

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
- Messaging, call buttons and notifications (Prompt 3), and the property workspace, resident profiles, registration and manager management (Prompt 4). See IMPLEMENTATION_REPORT.md. Manager self-registration: `/register?role=manager`.

## Validation

Run `npm install`, `npm run lint`, `npx tsc --noEmit`, and `npm run build` with Node.js 20+ in an environment with package-registry access. The supplied archive did not include `node_modules`; commands must be run after dependency installation.
