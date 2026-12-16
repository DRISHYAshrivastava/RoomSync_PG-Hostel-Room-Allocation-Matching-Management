'use client';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';

// Owners can run any property themselves, with or without a manager.
export default function PropertyTiles() {
  const { properties, accounts, enquiries, currentAccount, activePropertyId } = useApp();
  const mine = properties.filter((p) => p.ownerId === currentAccount?.id && (activePropertyId === 'all' || p.id === activePropertyId));
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-extrabold text-slate-900">Your properties</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {mine.map((p) => {
          const manager = accounts.find((a) => a.role === 'manager' && a.status === 'active' && a.propertyIds?.includes(p.id));
          const pending = enquiries.filter((e) => e.propertyId === p.id && e.status === 'pending').length;
          return (
            <div key={p.id} className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="truncate font-bold text-slate-900">{p.name}</p>
              <p className="text-xs text-slate-600">{p.availableBeds} of {p.totalBeds} beds vacant, {pending} new enquiries</p>
              <p className={`w-fit rounded-full px-2 py-0.5 text-[11px] font-bold ${manager ? 'bg-blue-100 text-blue-800' : 'bg-emerald-100 text-emerald-800'}`}>{manager ? `Managed by ${manager.name}` : 'Managed by you'}</p>
              <Link href={`/owner/property/${p.id}`} className="block rounded-xl bg-violet-600 py-2 text-center text-xs font-bold text-white">Manage rooms, residents and rent</Link>
            </div>
          );
        })}
      </div>
    </section>
  );
}
