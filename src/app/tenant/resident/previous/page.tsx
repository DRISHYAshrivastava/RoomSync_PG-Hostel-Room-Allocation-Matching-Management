'use client';

import React from 'react';
import Link from 'next/link';
import { History, ChevronRight } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import ResidentNav from '@/components/ops/ResidentNav';
import { accommodationHistory } from '@/lib/resident';
import { formatDate, formatINR } from '@/lib/utils';

/** Every stay that has ended. Opening one shows everything that was submitted during it, exactly as it was. */
export default function PreviousPGs() {
  const { stays, properties: listed, stayProperties, documents, payments, complaints, reviews, residents, allResidents, currentAccount } = useApp();
  const all = accommodationHistory({ stays, properties: [...listed, ...stayProperties], documents, payments, complaints, reviews, residents: allResidents ?? residents }, currentAccount?.id);
  const past = all.filter((x) => !x.current);
  return (
    <div className="space-y-5 pb-16 text-slate-900">
      <ResidentNav />
      <div><h1 className="flex items-center gap-2 text-2xl font-black"><History className="h-6 w-6 text-indigo-600" />Previous PGs</h1>
        <p className="text-sm text-slate-600">When a checkout is approved, the stay moves here. Nothing is deleted: open a stay to see its documents, payments, mess and food, complaints and review.</p></div>
      {past.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-violet-200 bg-white p-8 text-center text-sm text-slate-600">No previous stays yet. After a checkout is approved, the PG you left appears here.</p>
      ) : (
        <ul className="space-y-3">{past.map((x) => (
          <li key={x.stay.id}>
            <Link href={`/tenant/resident/previous/${x.stay.residentId}`} className="flex items-center justify-between gap-3 rounded-2xl border border-violet-200 bg-white p-4 hover:border-violet-400">
              <div className="min-w-0"><p className="font-extrabold">{x.property?.name ?? 'Property'}</p>
                <p className="text-xs text-slate-600">Room {x.stay.roomNo}, Bed {x.stay.bed} · {formatDate(x.stay.checkIn)} to {x.stay.actualCheckout ? formatDate(x.stay.actualCheckout) : 'checked out'} · {formatINR(x.stay.rent)}/month</p>
                <p className="mt-1 text-[11px] text-slate-600">{x.documents} document{x.documents === 1 ? '' : 's'} · {x.payments} payment record{x.payments === 1 ? '' : 's'} · {x.complaints} complaint{x.complaints === 1 ? '' : 's'}{x.review ? ' · reviewed' : ''}</p></div>
              <ChevronRight className="h-5 w-5 shrink-0 text-violet-500" aria-hidden />
            </Link>
          </li>))}
        </ul>
      )}
    </div>
  );
}
