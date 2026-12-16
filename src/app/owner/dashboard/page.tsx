'use client';
import PropertyTiles from '@/components/owner/PropertyTiles';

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
  ResponsiveContainer,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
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
  const { properties, enquiries, updateEnquiryStatus, tenantProfile, currentAccount, activePropertyId, complaints } = useApp();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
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

  // Chart data: Monthly Occupancy Trend
  const rows = ownerProperties.map((p) => ({ month: p.name, occupancy: p.totalBeds ? Math.round(((p.totalBeds - p.availableBeds) / p.totalBeds) * 100) : 0 }));
  const occupancyTrendData = rows.length === 1 ? [rows[0], { ...rows[0], month: ' ' }] : rows;

  // Chart data: Sharing Demand
  const sharingDemandData = [
    { name: 'Double Sharing', value: 48, color: '#4F46E5' },
    { name: 'Single Room', value: 28, color: '#0284C7' },
    { name: 'Triple Sharing', value: 18, color: '#3B82F6' },
    { name: 'Four Sharing', value: 6, color: '#8B5CF6' },
  ];

  // Chart data: Tenant Budget Distribution in Sector 15/22
  const rentsAsked = enquiries.filter((e) => ownedPropertyIds.has(e.propertyId)).map((e) => e.monthlyRent);
  const budgetDistData = ([['< ₹7,000', 0, 7000], ['₹7k - ₹9k', 7000, 9000], ['₹9k - ₹12k', 9000, 12000], ['> ₹12,000', 12000, Infinity]] as const)
    .map(([range, lo, hi]) => ({ range, students: rentsAsked.filter((r) => r >= lo && r < hi).length }));

  // Sample prospective tenant matches for Green Nest PG
  const targetProperty = ownerProperties[0] || properties[0];
  const sampleMatch = targetProperty ? calculateRoomMatch(targetProperty, tenantProfile) : null;

  return (
    <div className="space-y-8 pb-16">
      <PropertyTiles />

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
                Occupancy by property (%)
              </h3>
              <p className="text-xs text-slate-500">
                Peak university admission spikes visible in August & November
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
                <AreaChart data={occupancyTrendData}>
                  <defs>
                    <linearGradient id="occupancyGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0284C7" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#0284C7" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ddd6fe" />
                  <XAxis dataKey="month" stroke="#475569" fontSize={11} />
                  <YAxis stroke="#475569" fontSize={11} domain={[0, 100]} />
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

        {/* Tenant Budget Distribution Chart */}
        <div className="bg-white p-5 sm:p-6 rounded-3xl border border-violet-200 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-extrabold text-base text-slate-900">
                Enquiries by rent range
              </h3>
              <p className="text-xs text-slate-500">
                Highest concentration in ₹7k–₹9k (fits Green Nest double sharing)
              </p>
            </div>
          </div>

          <div className="h-60 w-full">
            {mounted && (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={budgetDistData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ddd6fe" />
                  <XAxis dataKey="range" stroke="#475569" fontSize={11} />
                  <YAxis stroke="#475569" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderColor: '#c4b5fd',
                      borderRadius: '12px',
                      color: '#1e1b4b',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="students" fill="#4F46E5" radius={[6, 6, 0, 0]} />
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
