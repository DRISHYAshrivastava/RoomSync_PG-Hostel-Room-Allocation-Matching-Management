'use client';
import { useState } from 'react';
import { useApp } from '@/context/AppContext';
import { isOpenReport } from '@/lib/moderation';
import ReportListingModal from './ReportListingModal';

/** "Report" on a listing card. Opens the report form; the report is saved in the shared store for the platform admin. */
export default function ReportButton({ propertyId, variant = 'pill' }: { propertyId: string; variant?: 'pill' | 'outline' }) {
  const { currentAccount, listingReports, properties } = useApp();
  const [open, setOpen] = useState(false);
  if (currentAccount?.role !== 'tenant') return null;
  const done = listingReports.some((r) => r.propertyId === propertyId && isOpenReport(r));
  const name = properties.find((p) => p.id === propertyId)?.name ?? 'this listing';
  return (
    <>
      <button type="button" disabled={done} className={variant === 'pill' ? 'rounded-full bg-white px-3 py-1 text-[11px] font-bold text-rose-700 shadow disabled:opacity-70' : 'flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-rose-200 bg-white text-xs font-semibold text-rose-700 shadow-sm hover:bg-rose-50 disabled:opacity-70'} onClick={(e) => { e.preventDefault(); e.stopPropagation(); setOpen(true); }}>
        {done ? 'Reported' : variant === 'pill' ? 'Report' : 'Report listing'}
      </button>
      {open && <ReportListingModal propertyId={propertyId} propertyName={name} onClose={() => setOpen(false)} />}
    </>
  );
}
