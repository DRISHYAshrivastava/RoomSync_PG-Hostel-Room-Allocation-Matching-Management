// Single import surface for every shared-store operation.
// Each operation is a pure function: (data, actorId, ...args) => OpResult. It checks permissions,
// returns an error and changes nothing if the check fails, and keeps derived values consistent.
export * from './ops/accounts';
export * from './ops/properties';
export * from './ops/residents';
export * from './ops/service';
export * from './ops/enquiries';
export * from './ops/comms';
export * from './ops/requests';
export * from './ops/offers';
export * from './ops/enquiryFlow';
export * from './ops/mess';
export { fail, recompute, findAllocationConflicts, SCHEMA_VERSION } from './storeCore';
export type { OpResult, Toast } from './storeCore';
