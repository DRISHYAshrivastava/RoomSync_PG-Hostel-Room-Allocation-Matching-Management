import type { DocumentCategory, DocumentVerification } from '@/types';
export const CATEGORY_LABEL: Record<DocumentCategory, string> = {
  'id-proof': 'ID proof', agreement: 'Rental / PG agreement', receipt: 'Receipt', supporting: 'Supporting document', attachment: 'Attachment', evidence: 'Evidence',
};
export const VERIFY_STYLE: Record<DocumentVerification, { label: string; cls: string }> = {
  pending: { label: 'Pending review', cls: 'bg-amber-100 text-amber-800' },
  verified: { label: 'Verified', cls: 'bg-emerald-100 text-emerald-800' },
  rejected: { label: 'Rejected', cls: 'bg-rose-100 text-rose-800' },
  'correction-requested': { label: 'Correction requested', cls: 'bg-orange-100 text-orange-800' },
};
export const ROLE_LABEL: Record<string, string> = { tenant: 'Resident', owner: 'Owner', manager: 'Manager', admin: 'Admin' };
