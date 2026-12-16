# RoomSync shared data layer (schema v5)

RoomSync is a **frontend prototype with mock data**. All data lives in the browser (localStorage). The sign-in is a
demo role login, **not** production authentication, and there is no backend, real payment processing, real VoIP or external AI.

## How it works

- `src/types/index.ts` holds every entity and `StoreData`, the single snapshot every dashboard reads and writes.
- `src/lib/storeOps.ts` (and `src/lib/ops/*`) holds pure operations: `(data, actorId, ...args) => { ok, data } | { ok: false, error }`.
  Each one checks the signed-in account's role and property access **inside the operation**. If the check fails it returns an
  error and changes nothing.
- `src/lib/permissions.ts` holds the access rules. `src/lib/selectors.ts` (`viewFor`) filters what each role may read.
- `src/context/demoStore.ts` is the React hook that runs operations, shows toasts and saves to localStorage. `AppContext` uses it.
- `src/lib/ids.ts` creates stable unique ids. Nothing uses `Date.now()` or list length for ids.
- `src/lib/migrate.ts` migrates saved data. `src/data/seedStore.ts` builds the demo data (all fictional).

## Rules the store enforces

- Owner: only properties they own. Manager: only properties explicitly in their assignment list (and owned by the manager's owner).
  Resident: only their own private records (roommates are shown without contact, rent or documents). Admin: listing moderation and accounts only.
- Bed occupancy comes from allocations only. `Property.totalBeds` and `availableBeds` are re-derived after every change.
  A bed cannot be allocated twice, a person cannot hold two beds, and occupied rooms, beds and properties cannot be archived.
- Nothing is hard-deleted. Removing a resident, property, account, room, bed or enquiry archives it. Stays, payments, documents,
  complaints, reviews and messages are kept. Archived accounts cannot sign in.
- File bytes are not stored in localStorage. `DocumentRecord` is metadata only (`fileRef` is reserved for IndexedDB). IDs must be masked.
- Anonymous reviews are redacted for owners and managers. Admin-only moderation actions keep an audit trail.

## Migration note (v4 and earlier -> v5)

1. On first load the app reads `roomsync_store` (v5). If it is missing, it reads the old keys `roomsync_v3_store`,
   `roomsync_properties` and `roomsync_enquiries`.
2. All saved accounts, properties, enquiries, complaints, reviews, rooms and residents are kept as they are. Only missing
   fields are filled in (resident status, check-in date, deposit, listing status, and so on).
3. The new collections are created from the records that actually exist. Every resident gets a stay and a rent record.
   Collections you already saved are never overwritten.
4. Occupancy counters are re-derived from the bed grid.
5. The old keys are **left in place**, and a one-time copy is written to `roomsync_backup_pre_v5`. The session is carried over.
6. Running the migration again gives the same result (idempotent). Future versions add a step to `migrateStore` and bump `SCHEMA_VERSION`.

"Reset demo data" (admin dashboard) is an explicit user action that restores the sample data. It is the only way data is replaced.

## Tests

`npm test` runs `tests/store.test.ts` (39 tests): duplicate allocation, wrong-owner access, wrong-manager access, resident and admin
permissions, non-destructive removal, unique ids, anonymous reviews, messaging and document access, moderation, and migration.

## Documents: upload, storage and viewing (added after v5)

- `src/lib/fileStore.ts` stores file **bytes in IndexedDB** (`roomsync_files`). `DocumentRecord` in the shared store keeps metadata only; `fileRef` is the IndexedDB key. No file or base64 goes into localStorage.
- Validation (client and store): PDF, JPG, PNG only, 5 MB maximum, clear error messages. ID numbers are kept as `XXXX XXXX 1234` (last 4 digits only).
- Residents: **Document vault** at `/tenant/resident/documents` (upload, preview, download, status, corrected re-upload). Owners and managers: Details / Documents tabs in the resident drawer (manager Residents page, owner property workspace) and a property-level Documents tab. Staff can mark verified, request a correction (note required), reject, and upload agreements or receipts that appear in the resident's vault.
- Documents are never deleted and stay visible after checkout. Access is enforced in `canViewDocument` and the store operations (another owner or an unassigned manager sees nothing).
- Demo files: seeded records with `demo: true` get a generated fictional PDF or PNG the first time they are opened.
- Limits (prototype): bytes live only in the browser that uploaded them, so a file uploaded on one device cannot be opened on another. A backend with object storage would replace `fileStore.ts`. Existing saved stores do not get the new demo documents unless demo data is reset.
