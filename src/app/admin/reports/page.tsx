'use client';
import { useApp } from '@/context/AppContext';
import { saveTrust, useTrust } from '@/lib/trust';

export default function AdminReports() {
  const { properties, accounts, removeProperty, removeAccount } = useApp();
  const { reports } = useTrust();
  const groups = [...new Set(reports.map((r) => r.propertyId))]
    .map((id) => ({ id, list: reports.filter((r) => r.propertyId === id), p: properties.find((p) => p.id === id) }))
    .sort((a, b) => b.list.length - a.list.length);
  const dismiss = (id: string) => saveTrust((t) => ({ reports: t.reports.filter((r) => r.propertyId !== id) }));
  const btn = 'rounded-lg px-3 py-1.5 text-xs font-bold';
  return (
    <div className="space-y-4 pb-16">
      <h1 className="text-2xl font-black">Reports</h1>
      {!groups.length && <p className="text-sm text-slate-600">No reports yet. Tenants can report a listing from its card.</p>}
      {groups.map(({ id, list, p }) => {
        const owner = accounts.find((a) => a.id === p?.ownerId);
        return (
          <section key={id} className="space-y-2 rounded-2xl border border-violet-200 bg-white p-4 text-sm">
            <p className="font-extrabold">{p?.name ?? 'Unknown listing'} <span className={list.length > 1 ? 'text-rose-700' : 'text-slate-500'}>({list.length} report{list.length > 1 ? 's' : ''})</span></p>
            <p className="text-xs text-slate-600">Owner: {owner?.name ?? 'unknown'} {owner?.phone}{p?.listingStatus === 'removed' ? '. Listing removed.' : ''}</p>
            <ul className="list-disc pl-5 text-xs">{list.map((r) => <li key={r.id}>{r.reason}</li>)}</ul>
            <div className="flex flex-wrap gap-2">
              {p && p.listingStatus !== 'removed' && <button className={`${btn} bg-rose-600 text-white`} onClick={() => window.confirm(`Remove ${p.name}?`) && removeProperty(id, 'Removed after reports')}>Remove listing</button>}
              {owner && owner.status !== 'archived' && <button className={`${btn} border border-rose-300 text-rose-700`} onClick={() => window.confirm(`Remove ${owner.name} and hide their listings?`) && removeAccount(owner.id)}>Remove owner</button>}
              <button className={`${btn} border border-slate-300`} onClick={() => dismiss(id)}>Dismiss</button>
            </div>
          </section>
        );
      })}
    </div>
  );
}
