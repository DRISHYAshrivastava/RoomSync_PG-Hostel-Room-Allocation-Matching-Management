'use client';

import React from 'react';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import { calculateRoomMatch, calculateRoommateMatch } from '@/lib/matchingEngine';
import PropertyCard from '@/components/tenant/PropertyCard';
import ActiveStayCard from '@/components/resident/ActiveStayCard';
import DashboardMess, { BedOfferBanner } from '@/components/mess/DashboardMess';
import { activeStayOf, enquiryHistory } from '@/lib/resident';
import RoommateCard from '@/components/tenant/RoommateCard';
import {
  Sparkles,
  Bed,
  Users,
  Heart,
  Send,
  ArrowRight,
  CheckCircle2,
  SlidersHorizontal,
  Compass,
} from 'lucide-react';

export default function TenantDashboard() {
  const {
    tenantProfile,
    properties,
    roommates,
    savedPropertyIds,
    enquiries,
    currentAccount,
    residents,
    stays,
    stayProperties,
  } = useApp();
  const displayName = currentAccount?.name ?? tenantProfile.name;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';
  // Only a real, live stay counts. Without one the page is pure discovery.
  const activeStay = activeStayOf(currentAccount?.id, { residents, stays, properties: [...properties, ...stayProperties] });
  const { all: myEnquiries, open: openEnquiries } = enquiryHistory(enquiries, currentAccount?.id);
  const visitsSet = myEnquiries.filter((e) => !!e.visitDate && ['visit-scheduled', 'rescheduled', 'completed'].includes(e.status)).length;

  // Compute live compatibility for all properties and sort by totalScore descending
  const matchedProperties = properties
    .map((prop) => ({
      property: prop,
      match: calculateRoomMatch(prop, tenantProfile),
    }))
    .sort((a, b) => b.match.totalScore - a.match.totalScore);

  // Compute live compatibility for all roommates and sort by totalScore descending
  const matchedRoommates = roommates
    .map((rm) => ({
      roommate: rm,
      match: calculateRoommateMatch(rm, tenantProfile),
    }))
    .sort((a, b) => b.match.totalScore - a.match.totalScore);

  const highMatchRoomsCount = matchedProperties.filter((p) => p.match.totalScore >= 70).length;
  const highMatchRoommatesCount = matchedRoommates.filter((r) => r.match.totalScore >= 75).length;
  const activeEnquiries = openEnquiries;

  return (
    <div className="space-y-8 pb-12">
      <BedOfferBanner />

      {/* Active stay first, when the account really has one */}
      <ActiveStayCard />

      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-violet-700 via-indigo-600 to-indigo-800 rounded-3xl p-6 sm:p-8 text-white relative overflow-hidden shadow-xl">
        <div className="absolute -right-10 -bottom-10 w-72 h-72 bg-white/20 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/30 border border-indigo-400/30 text-white/90 text-xs font-semibold mb-3">
            <Sparkles className="w-3.5 h-3.5 text-sky-100" />
            <span>Intelligent Decision Support Active</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            {greeting}, {displayName.split(' ')[0]}!
          </h2>
          <p className="text-sm sm:text-base text-white/90 mt-1.5 font-normal leading-relaxed">
            Here are your personalized PG accommodation and compatible roommate recommendations calibrated against your budget (₹{tenantProfile.budgetMin.toLocaleString('en-IN')}–₹{tenantProfile.budgetMax.toLocaleString('en-IN')}) and {tenantProfile.collegeOrWorkplace} proximity.
          </p>

          <div className="flex flex-wrap items-center gap-3 mt-5">
            <Link
              href="/tenant/rooms"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold transition-all shadow-md active:scale-95"
            >
              <Compass className="w-4 h-4" />
              <span>Explore All {properties.length} Rooms</span>
            </Link>
            <Link
              href="/tenant/preferences"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/20 hover:bg-white/20 text-white text-xs font-semibold backdrop-blur border border-white/30 transition-all"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Adjust Lifestyle Preferences</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Mess & Food: its own colour so it stands out */}
      <DashboardMess />

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <Link
          href="/tenant/rooms"
          className="bg-white p-5 rounded-2xl border border-violet-200 hover:border-indigo-300 hover:shadow-md transition-all group"
        >
          <div className="flex items-center justify-between text-slate-600 mb-3">
            <span className="text-xs font-bold uppercase tracking-wider">Compatible Rooms</span>
            <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600 group-hover:scale-110 transition-transform">
              <Bed className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            {highMatchRoomsCount}
          </div>
          <p className="text-xs text-slate-600 mt-1">
            Properties scoring ≥70% match
          </p>
        </Link>

        <Link
          href="/tenant/roommates"
          className="bg-white p-5 rounded-2xl border border-violet-200 hover:border-sky-300 hover:shadow-md transition-all group"
        >
          <div className="flex items-center justify-between text-slate-600 mb-3">
            <span className="text-xs font-bold uppercase tracking-wider">Compatible Roommates</span>
            <div className="p-2.5 rounded-xl bg-sky-50 text-sky-700 group-hover:scale-110 transition-transform">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            {highMatchRoommatesCount}
          </div>
          <p className="text-xs text-slate-600 mt-1">
            Sharing profiles with high lifestyle sync
          </p>
        </Link>

        <Link
          href="/tenant/rooms?filter=saved"
          className="bg-white p-5 rounded-2xl border border-violet-200 hover:border-rose-300 hover:shadow-md transition-all group"
        >
          <div className="flex items-center justify-between text-slate-600 mb-3">
            <span className="text-xs font-bold uppercase tracking-wider">Saved Rooms</span>
            <div className="p-2.5 rounded-xl bg-rose-50 text-rose-600 group-hover:scale-110 transition-transform">
              <Heart className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            {savedPropertyIds.length}
          </div>
          <p className="text-xs text-slate-600 mt-1">
            Shortlisted for quick review
          </p>
        </Link>

        <Link
          href="/tenant/requests"
          className="bg-white p-5 rounded-2xl border border-violet-200 hover:border-emerald-300 hover:shadow-md transition-all group"
        >
          <div className="flex items-center justify-between text-slate-600 mb-3">
            <span className="text-xs font-bold uppercase tracking-wider">Active Enquiries</span>
            <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700 group-hover:scale-110 transition-transform">
              <Send className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            {activeEnquiries.length}
          </div>
          <p className="text-xs text-slate-600 mt-1">
            Pending response / visit booked
          </p>
        </Link>
      </div>

      {/* Accommodation Journey: every number comes from real records */}
      {!activeStay && (() => {
        const stage = myEnquiries.some((e) => e.status === 'completed') ? 4 : myEnquiries.length > 0 ? 3 : savedPropertyIds.length > 0 ? 2 : 1;
        const steps = [
          { n: 1, title: 'Preferences set', sub: 'Your match profile drives the scores', done: stage > 1 },
          { n: 2, title: 'Shortlisted', sub: `${savedPropertyIds.length} propert${savedPropertyIds.length === 1 ? 'y' : 'ies'} saved`, done: stage > 2 },
          { n: 3, title: 'Host Enquiries', sub: `${myEnquiries.length} sent • ${visitsSet} visit${visitsSet === 1 ? '' : 's'} set`, done: stage > 3 },
          { n: 4, title: 'Bed Allocation', sub: stage === 4 ? 'Bed confirmed by your host' : 'Final confirmation', done: false },
        ];
        return (
          <div className="bg-white rounded-2xl p-5 sm:p-6 border border-violet-200 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-extrabold text-base text-slate-900">Your Accommodation Journey</h3>
                <p className="text-xs text-slate-600">Track progression from preference discovery to room confirmation</p>
              </div>
              <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-full">Stage {stage} of 4</span>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-1">
              {steps.map((st) => (
                <div key={st.n} className={`flex items-center gap-3 p-3 rounded-xl border ${st.n === stage ? 'bg-indigo-50/70 border-indigo-200' : 'bg-violet-50 border-violet-100'} ${st.n > stage ? 'opacity-60' : ''}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs flex-shrink-0 ${st.done ? 'bg-emerald-100 text-emerald-700' : st.n === stage ? 'bg-gradient-to-r from-sky-600 to-violet-600 text-white' : 'bg-violet-200 text-slate-600'}`}>{st.done ? <CheckCircle2 className="w-4 h-4" /> : st.n}</div>
                  <div><div className="text-xs font-bold text-slate-900">{st.title}</div><div className="text-[11px] text-slate-600">{st.sub}</div></div>
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      {/* Histories */}
      <div className="grid gap-3 sm:grid-cols-3">
        {[['Search History', 'Re-run and save your searches', '/tenant/history?tab=search'], ['Enquiry History', 'Every enquiry and its outcome', '/tenant/history?tab=enquiries'], ['Accommodation History', 'Your past and current stays', '/tenant/history?tab=stays']].map(([t, d, h]) => (
          <Link key={t} href={h} className="rounded-2xl border border-violet-200 bg-white p-4 hover:border-indigo-300 hover:shadow-md transition-all"><p className="text-sm font-extrabold text-slate-900">{t}</p><p className="text-xs text-slate-600">{d}</p></Link>
        ))}
      </div>

      {/* Best Accommodation Matches */}
      <div>
        <div className="flex items-end justify-between mb-5">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-600 mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Tailored Allocation Engine</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Your Best Room Matches
            </h3>
            <p className="text-xs text-slate-600">
              Ranked by weighted compatibility (Budget, Distance from {tenantProfile.collegeOrWorkplace}, Sharing arrangement, Amenities, Lifestyle)
            </p>
          </div>
          <Link
            href="/tenant/rooms"
            className="hidden sm:inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-800 transition-colors"
          >
            <span>View All ({matchedProperties.length})</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {matchedProperties.slice(0, 3).map(({ property }) => (
            <PropertyCard
              key={property.id}
              property={property}
              tenant={tenantProfile}
            />
          ))}
        </div>
      </div>

      {/* Suggested Roommates Section */}
      <div>
        <div className="flex items-end justify-between mb-5">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-700 mb-1">
              <Users className="w-3.5 h-3.5" />
              <span>Roommate Harmony Engine</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Suggested Roommates
            </h3>
            <p className="text-xs text-slate-600">
              Students and peers matching your sleep schedule ({tenantProfile.sleepSchedule}), quiet study environment, and dietary preferences
            </p>
          </div>
          <Link
            href="/tenant/roommates"
            className="hidden sm:inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-800 transition-colors"
          >
            <span>Explore All Roommates ({matchedRoommates.length})</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {matchedRoommates.slice(0, 3).map(({ roommate }) => (
            <RoommateCard key={roommate.id} roommate={roommate} />
          ))}
        </div>
      </div>
    </div>
  );
}
