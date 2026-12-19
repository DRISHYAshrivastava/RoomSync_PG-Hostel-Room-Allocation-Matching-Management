import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Sparkles, Shield } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-white text-slate-700 border-t border-violet-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-9">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <Image src="/roomsync-logo.webp" alt="RoomSync" width={52} height={52} className="rounded-xl bg-white object-contain" />
            <div>
              <div className="font-extrabold text-xl text-slate-900">Room<span className="text-sky-700">Sync</span></div>
              <p className="text-xs text-slate-500">Find the right room. Match with the right roommate.</p>
            </div>
          </div>
          <nav className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
            <Link href="/tenant/rooms" className="hover:text-slate-900">Explore PGs</Link>
            <Link href="/tenant/roommates" className="hover:text-slate-900">Smart Roommate Match</Link>
            <Link href="/login" className="hover:text-slate-900">Login</Link>
            <Link href="/owner/dashboard" className="hover:text-slate-900">Owner Portal</Link>
          </nav>
        </div>
        <div className="mt-7 pt-5 border-t border-violet-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-600">
          <span>RoomSync · Smart accommodation and roommate matching</span>
          <span className="inline-flex items-center gap-1.5"><Shield className="w-3.5 h-3.5 text-emerald-700" /> Demo prototype with mock data</span>
        </div>
      </div>
    </footer>
  );
}
