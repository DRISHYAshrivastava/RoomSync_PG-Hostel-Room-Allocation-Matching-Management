'use client';

import StaffSummary from '@/components/ops/StaffSummary';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useApp } from '@/context/AppContext';
import { calculateRoomMatch } from '@/lib/matchingEngine';
import { formatINR } from '@/lib/utils';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from 'recharts';
import {
  Building2,
  Bed,
  CheckCircle2,
  Clock,
  Sparkles,
  ArrowUpRight,
  TrendingUp,
  Users,
  Check,
  Send,
  Plus,
} from 'lucide-react';

export default function OwnerDashboard() {
  const { properties, enquiries, updateEnquiryStatus, tenantProfile, currentAccount, activePropertyId, complaints, allResidents, stays, rooms } = useApp();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // Intentional: flips once after hydration so localStorage-backed data never mismatches server HTML.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  // Filter properties owned by Demo Owner
  const ownerProperties = properties.filter(
    (p) => p.ownerId === currentAccount?.id && (activePropertyId === 'all' || p.id === activePropertyId)
  );

  const totalBeds = ownerProperties.reduce((acc, p) => acc + p.totalBeds, 0);
  const vacantBeds = ownerProperties.reduce((acc, p) => acc + p.availableBeds, 0);
  const occupiedBeds = totalBeds - vacantBeds;
  const occupancyRate = totalBeds > 0 ? ((occupiedBeds / totalBeds) * 100).toFixed(1) : '0';
  const ownedPropertyIds = new Set(ownerProperties.map((p) => p.id));
  const pendingEnquiries = enquiries.filter((e) => ownedPropertyIds.has(e.propertyId) && e.status === 'pending');

  const selectedLabel = ownerProperties.length === 1 ? ownerProperties[0].name : `all ${ownerProperties.length} properties`;
  const idsKey = ownerProperties.map((p) => p.id).join(',');

  // Chart 1: occupancy trend for the selected property (or all of them), built from real check-in / check-out dates.
  // The latest month always uses today's live bed count so it matches the Occupancy Rate card above.
  const occupancyTrendData = (() => {
    const ids = new Set(idsKey ? idsKey.split(',') : []);
    const beds = ownerProperties.reduce((acc, p) => acc + p.totalBeds, 0);
    const liveRate = beds > 0 ? (ownerProperties.reduce((acc, p) => acc + (p.totalBeds - p.availableBeds), 0) / beds) * 100 : 0;
    const checkoutOf = new Map<string, string>();
    for (const st of stays) if (st.actualCheckout) checkoutOf.set(st.residentId, st.actualCheckout);
    const mine = allResidents.filter((r) => ids.has(r.propertyId));
    const now = new Date();
    const points: { month: string; occupancy: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const first = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const label = first.toLocaleString('en-US', { month: 'short' });
      if (i === 0) {
        points.push({ month: `${label} (Now)`, occupancy: Math.round(liveRate * 10) / 10 });
        continue;
      }
      const last = new Date(first.getFullYear(), first.getMonth() + 1, 0);
      const end = `${last.getFullYear()}-${String(last.getMonth() + 1).padStart(2, '0')}-${String(last.getDate()).padStart(2, '0')}`;
      const occupied = mine.filter((r) => {
        if (!r.checkInDate || r.checkInDate > end) return false;
        const out = checkoutOf.get(r.id) ?? (r.status === 'checked-out' ? r.archivedAt?.slice(0, 10) : undefined);
        return !out || out > end;
      }).length;
      points.push({ month: label, occupancy: beds > 0 ? Math.min(100, Math.round((occupied / beds) * 1000) / 10) : 0 });
    }
    return points;
  })();

  // Chart 2: bed status. One bar per property when "All properties" is selected, a donut when a single property is.
  const singleProperty = ownerProperties.length === 1;
  const perPropertyBeds = ownerProperties.map((p) => {
    let occupied = 0;
    let notice = 0;
    let vacant = 0;
    for (const room of rooms) {
      if (room.propertyId !== p.id) continue;
      for (const b of room.beds) {
        if (b.status === 'vacant') vacant += 1;
        else if (b.status === 'notice') notice += 1;
        else occupied += 1;
      }
    }
    return { name: p.name, occupied, notice, vacant };
  });
  const bedStatusSlices = [
    { name: 'Occupied', value: perPropertyBeds.reduce((a, r) => a + r.occupied, 0), color: '#4F46E5' },
    { name: 'On notice', value: perPropertyBeds.reduce((a, r) => a + r.notice, 0), color: '#0284C7' },
    { name: 'Vacant', value: perPropertyBeds.reduce((a, r) => a + r.vacant, 0), color: '#F59E0B' },
  ].filter((x) => x.value > 0);
  const hasBeds = bedStatusSlices.length > 0;

  // Sample prospective tenant matches for Green Nest PG
  const targetProperty = ownerProperties[0];
  const sampleMatch = targetProperty ? calculateRoomMatch(targetProperty, tenantProfile) : null;

  return (
    <div className="space-y-8 pb-16">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-violet-700 via-indigo-600 to-sky-600 rounded-3xl p-6 sm:p-8 border border-violet-200 text-white relative overflow-hidden shadow-xl">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-sky-100 border border-sky-300 text-xs font-semibold mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Smarter Tenant Matching • Better Occupancy</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            Welcome back, {currentAccount?.name}
          </h2>
          <p className="text-xs sm:text-sm text-white/85 mt-1.5 font-normal leading-relaxed">
            Managing {ownerProperties.length} listed properties. Review occupancy, enquiries, resident needs and rule-based roommate compatibility from one workspace.
          </p>

          <div className="flex flex-wrap items-center gap-3 mt-5">
            <Link
              href="/owner/rooms/add"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold transition-all shadow-md active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>List New Property</span>
            </Link>
            <Link
              href="/owner/requests"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-violet-50 hover:bg-violet-100 text-slate-800 text-xs font-semibold border border-violet-200"
            >
              <Clock className="w-4 h-4 text-amber-700" />
              <span>Review {pendingEnquiries.length} Pending Enquiries</span>
            </Link>
          </div>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        <div className="bg-white p-4 rounded-2xl border border-violet-200">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
            Properties
          </span>
          <strong className="text-2xl font-black text-slate-900 mt-1 block">
            {ownerProperties.length}
          </strong>
          <span className="text-[10px] text-sky-700 font-medium">All Verified</span>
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
            Occupied
          </span>
          <strong className="text-2xl font-black text-indigo-700 mt-1 block">
            {occupiedBeds}
          </strong>
          <span className="text-[10px] text-indigo-700 font-medium">Active tenants</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-violet-200">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
            Vacant Beds
          </span>
          <strong className="text-2xl font-black text-amber-700 mt-1 block">
            {vacantBeds}
          </strong>
          <span className="text-[10px] text-amber-700 font-medium">Available now</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-violet-200">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
            Occupancy Rate
          </span>
          <strong className="text-2xl font-black text-emerald-700 mt-1 block">
            {occupancyRate}%
          </strong>
          <span className="text-[10px] text-emerald-700 font-medium">Current capacity</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-violet-200">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
            Pending Enquiries
          </span>
          <strong className="text-2xl font-black text-sky-700 mt-1 block">
            {pendingEnquiries.length}
          </strong>
          <span className="text-[10px] text-sky-700 font-medium">Awaiting reply</span>
        </div>
      </div>

      {/* Analytics Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Occupancy Trend Chart */}
        <div className="bg-white p-5 sm:p-6 rounded-3xl border border-violet-200 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-extrabold text-base text-slate-900">
                Monthly Occupancy Trend (%)
              </h3>
              <p className="text-xs text-slate-500">
                Last 6 months for {selectedLabel}
              </p>
            </div>
            <span className="text-xs font-bold text-sky-700 flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" />
              Trend snapshot
            </span>
          </div>

          <div className="h-60 w-full">
            {mounted && (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart key={`trend-${idsKey}`} data={occupancyTrendData}>
                  <defs>
                    <linearGradient id="occupancyGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0284C7" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#0284C7" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ddd6fe" />
                  <XAxis dataKey="month" stroke="#475569" fontSize={11} />
                  <YAxis stroke="#475569" fontSize={11} domain={[0, 100]} unit="%" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderColor: '#c4b5fd',
                      borderRadius: '12px',
                      color: '#1e1b4b',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="occupancy"
                    stroke="#0284C7"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#occupancyGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Bed Occupancy Chart */}
        <div className="bg-white p-5 sm:p-6 rounded-3xl border border-violet-200 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-extrabold text-base text-slate-900">
                {singleProperty ? 'Bed Occupancy Split' : 'Bed Occupancy by Property'}
              </h3>
              <p className="text-xs text-slate-500">
                Occupied, on-notice and vacant beds in {selectedLabel}
              </p>
            </div>
          </div>

          <div className="h-60 w-full">
            {mounted && !hasBeds && (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">
                No rooms added for this selection yet.
              </div>
            )}
            {mounted && hasBeds && singleProperty && (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart key={`split-${idsKey}`}>
                  <Pie data={bedStatusSlices} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={3}>
                    {bedStatusSlices.map((slice) => (
                      <Cell key={slice.name} fill={slice.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderColor: '#c4b5fd',
                      borderRadius: '12px',
                      color: '#1e1b4b',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                </PieChart>
              </ResponsiveContainer>
            )}
            {mounted && hasBeds && !singleProperty && (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart key={`beds-${idsKey}`} data={perPropertyBeds}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ddd6fe" />
                  <XAxis
                    dataKey="name"
                    stroke="#475569"
                    fontSize={10}
                    interval={0}
                    tickFormatter={(v: string) => (v.length > 11 ? `${v.slice(0, 10)}…` : v)}
                  />
                  <YAxis stroke="#475569" fontSize={11} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderColor: '#c4b5fd',
                      borderRadius: '12px',
                      color: '#1e1b4b',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="occupied" name="Occupied" stackId="beds" fill="#4F46E5" />
                  <Bar dataKey="notice" name="On notice" stackId="beds" fill="#0284C7" />
                  <Bar dataKey="vacant" name="Vacant" stackId="beds" fill="#F59E0B" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Recommended Tenant Matches for Demo Owner's properties */}
      <div className="bg-white p-6 sm:p-7 rounded-3xl border border-violet-200 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-700 mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Proactive Occupancy Fill Engine</span>
            </div>
            <h3 className="text-xl font-black text-slate-900">
              Recommended Prospective Tenant Matches
            </h3>
            <p className="text-xs text-slate-500">
              Students seeking accommodation matching your vacant rooms in Green Nest PG and Urban Stay
            </p>
          </div>
          <Link
            href="/owner/tenants"
            className="text-xs font-bold text-sky-700 hover:text-sky-700 flex items-center gap-1"
          >
            <span>View All Prospective Tenants</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Tenant match card preview */}
        {targetProperty && sampleMatch && (
          <div className="bg-white/90 rounded-2xl border border-violet-200 p-5 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className="relative w-14 h-14 rounded-2xl overflow-hidden bg-violet-50 flex-shrink-0">
                  <Image
                    src={tenantProfile.photoUrl}
                    alt={tenantProfile.name}
                    fill
                    sizes="56px"
                    className="object-cover"
                  />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <strong className="text-slate-900 text-base font-extrabold">
                      {tenantProfile.name}
                    </strong>
                    <span className="text-xs text-slate-500">
                      ({tenantProfile.age}y, {tenantProfile.occupation})
                    </span>
                    <span className="text-[10px] font-bold text-sky-700 bg-sky-100 px-2 py-0.5 rounded-full border border-sky-300">
                      {sampleMatch.totalScore}% Compatibility
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Enrolled at <strong>{tenantProfile.collegeOrWorkplace}</strong> • Target Rent: {formatINR(tenantProfile.budgetMin)}–{formatINR(tenantProfile.budgetMax)}
                  </p>
                  <p className="text-xs text-slate-700 mt-1.5 italic">
                    Matched for: <strong className="text-sky-700">{targetProperty.name}</strong> (Vacant Double Sharing)
                  </p>
                </div>
              </div>

              {/* Action */}
              <div className="flex items-center gap-2">
                <Link
                  href="/owner/requests"
                  className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs shadow-md transition-all"
                >
                  Inspect Enquiry & Slot Visit
                </Link>
              </div>
            </div>

            {/* Why this tenant is suitable */}
            <div className="p-3.5 rounded-xl bg-white border border-violet-200 text-xs space-y-1.5">
              <span className="font-bold text-sky-700 uppercase tracking-wider text-[10px] flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Why this tenant is suitable for your property:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-700">
                <div className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-sky-700 flex-shrink-0" />
                  <span>Budget (₹{tenantProfile.budgetMax.toLocaleString('en-IN')}) meets monthly rent (₹{targetProperty.monthlyRent.toLocaleString('en-IN')})</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-sky-700 flex-shrink-0" />
                  <span>Early sleeper matches your 10:30 PM quiet hours</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-sky-700 flex-shrink-0" />
                  <span>Pure vegetarian food requirement aligns with kitchen rules</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-sky-700 flex-shrink-0" />
                  <span>Target move-in ({tenantProfile.preferredMoveInDate}) matches current vacancy</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
      <StaffSummary href="/owner/staff" propertyIds={ownerProperties.map((p) => p.id)} />
    </div>
  );
}
