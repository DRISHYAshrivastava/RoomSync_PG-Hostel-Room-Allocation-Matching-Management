import React from 'react';
import Link from 'next/link';

export default function NotResident() {
  return (
    <div className="bg-white border border-violet-200 rounded-2xl p-8 text-center space-y-3">
      <h2 className="font-black text-lg text-slate-900">No PG stay yet</h2>
      <p className="text-sm text-slate-600">My PG unlocks once your owner or manager allocates you a bed. Until then, keep searching and sending enquiries.</p>
      <Link href="/tenant/rooms" className="inline-block px-4 py-2 rounded-xl bg-gradient-to-r from-sky-600 to-violet-600 text-white text-xs font-bold">Explore rooms</Link>
    </div>
  );
}
