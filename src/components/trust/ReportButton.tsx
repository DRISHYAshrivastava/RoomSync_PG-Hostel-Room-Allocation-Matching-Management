'use client';
import { useApp } from '@/context/AppContext';
import { saveTrust, uid, useTrust } from '@/lib/trust';

export default function ReportButton({ propertyId }: { propertyId: string }) {
  const { currentAccount } = useApp();
  const { reports } = useTrust();
  if (currentAccount?.role !== 'tenant') return null;
  const done = reports.some((r) => r.propertyId === propertyId && r.by === currentAccount.id);
  return (
    <button type="button" disabled={done} className="rounded-full bg-white px-3 py-1 text-[11px] font-bold text-rose-700 shadow"
      onClick={() => {
        const reason = window.prompt('What is wrong with this listing?')?.trim();
        if (reason) saveTrust((t) => ({ reports: [...t.reports, { id: uid(), propertyId, by: currentAccount.id, reason }] }));
      }}>
      {done ? 'Reported' : 'Report'}
    </button>
  );
}
