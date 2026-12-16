'use client';

import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import { ArrowRight, RotateCcw, Award } from 'lucide-react';

export default function AdminDashboard() {
  const { properties, enquiries, resetDemoData, accounts, residents } = useApp();

  const totalBeds = properties.reduce((acc, p) => acc + p.totalBeds, 0);
  const vacantBeds = properties.reduce((acc, p) => acc + p.availableBeds, 0);
  const occupiedBeds = totalBeds - vacantBeds;
  const avgOccupancy = totalBeds > 0 ? ((occupiedBeds / totalBeds) * 100).toFixed(1) : '0';
  const ownerCount = accounts.filter((a) => a.role === 'owner').length;
  const managerCount = accounts.filter((a) => a.role === 'manager').length;
  const activeAccounts = accounts.filter((a) => a.status === 'active').length;
  const suspendedAccounts = accounts.filter((a) => a.status === 'suspended').length;

  return (
    <div className="space-y-8 pb-16">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-violet-700 via-indigo-600 to-sky-600 rounded-3xl p-6 sm:p-8 border border-purple-900/50 text-white relative overflow-hidden shadow-xl">
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-500/20 text-white/90 border border-purple-400/30 text-xs font-semibold mb-3">
            <Award className="w-3.5 h-3.5 text-purple-400" />
            <span>Platform supervision & control</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            RoomSync Platform Supervision & Analytics
          </h2>
          <p className="text-xs sm:text-sm text-white/85 mt-1.5 font-normal leading-relaxed">
            Platform-level account and listing overview. Property maintenance workflows remain with PG Owners and Managers.
          </p>

          <div className="flex flex-wrap items-center gap-3 mt-5">
            <button
              onClick={() => {
                if (window.confirm('Reset all demo state to fresh mock data?')) {
                  resetDemoData();
                }
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold transition-all shadow-md active:scale-95"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset demo data</span>
            </button>
            <Link
              href="/tenant/dashboard"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-50 hover:bg-violet-100 text-slate-800 text-xs font-semibold border border-violet-200"
            >
              <span>Test as Prospective Tenant</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 sm:gap-4">
        <div className="bg-white p-4 rounded-2xl border border-violet-200">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
            Total Tenants
          </span>
          <strong className="text-2xl font-black text-slate-900 mt-1 block">
            {residents.length}
          </strong>
          <span className="text-[10px] text-violet-700 font-medium">Resident records</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-violet-200">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
            PG Owners
          </span>
          <strong className="text-2xl font-black text-slate-900 mt-1 block">
            {ownerCount}
          </strong>
          <span className="text-[10px] text-sky-700 font-medium">Registered owner accounts</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-violet-200">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
            Properties
          </span>
          <strong className="text-2xl font-black text-slate-900 mt-1 block">
            {properties.length}
          </strong>
          <span className="text-[10px] text-slate-500 font-medium">Listings</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-violet-200">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
            Total Beds
          </span>
          <strong className="text-2xl font-black text-slate-900 mt-1 block">
            {totalBeds}
          </strong>
          <span className="text-[10px] text-slate-500 font-medium">Capacity</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-violet-200">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
            Avg Occupancy
          </span>
          <strong className="text-2xl font-black text-emerald-700 mt-1 block">
            {avgOccupancy}%
          </strong>
          <span className="text-[10px] text-emerald-700 font-medium">Calculated from listings</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-violet-200">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
            Active Enquiries
          </span>
          <strong className="text-2xl font-black text-amber-700 mt-1 block">
            {enquiries.length}
          </strong>
          <span className="text-[10px] text-amber-700 font-medium">Pipeline</span>
        </div>

      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[
          ['Registered accounts', accounts.length],
          ['Active accounts', activeAccounts],
          ['Suspended accounts', suspendedAccounts],
          ['PG managers', managerCount],
          ['Total enquiries', enquiries.length],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-violet-200 bg-white p-4">
            <p className="text-xs text-slate-500">{label}</p>
            <p className="mt-1 text-2xl font-black text-slate-900">{value}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
