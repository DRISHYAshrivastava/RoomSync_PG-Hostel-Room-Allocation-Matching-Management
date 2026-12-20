'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { EnquiryStatusBadge } from '@/components/enquiry/enquiryUi';
import { useApp } from '@/context/AppContext';
import { Enquiry, EnquiryStatus } from '@/types';
import { formatINR, formatDate } from '@/lib/utils';
import {
  Inbox,
  CheckCircle2,
  XCircle,
  Calendar,
  Clock,
  Phone,
  GraduationCap,
  Sparkles,
  X,
} from 'lucide-react';

export default function OwnerRequestsPage() {
  const { enquiries, updateEnquiryStatus, properties, currentAccount, activePropertyId, residents, bedOffers } = useApp();
  const ownedPropertyIds = new Set(properties.filter((p) => p.ownerId === currentAccount?.id && (activePropertyId === 'all' || p.id === activePropertyId)).map((p) => p.id));
  const ownerEnquiries = enquiries.filter((enquiry) => ownedPropertyIds.has(enquiry.propertyId));

  const [schedulingEnquiry, setSchedulingEnquiry] = useState<Enquiry | null>(null);
  const [visitDate, setVisitDate] = useState('2026-11-02 11:30 AM');

  const handleScheduleVisit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!schedulingEnquiry) return;
    updateEnquiryStatus(schedulingEnquiry.id, 'visit-scheduled', visitDate);
    setSchedulingEnquiry(null);
  };

  return (
    <div className="space-y-8 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider text-sky-700 bg-sky-100 px-2.5 py-0.5 rounded-full border border-sky-300">
              Host Request Manager
            </span>
            <span className="text-xs text-slate-500 font-semibold">
              Live Cross-Role Synchronization
            </span>
          </div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">
            Tenant Enquiries & Allocation Pipeline
          </h2>
          <p className="text-xs text-slate-500">
            Accepting requests or scheduling visits immediately updates the tenant&apos;s portal in real-time.
          </p>
        </div>
      </div>

      {/* Enquiries List */}
      <div className="space-y-4">
        {ownerEnquiries.length === 0 && <p className="rounded-2xl border border-violet-200 bg-white p-6 text-sm text-slate-500">No enquiries for your properties yet.</p>}
        {ownerEnquiries.map((enquiry) => {
          const awaiting = enquiry.status === 'pending' || enquiry.status === 'viewed';
          const hasSlot = enquiry.status === 'visit-scheduled' || enquiry.status === 'rescheduled';
          // Already staying at this property: greyed out, no call, no chat, no offer. Nothing about other properties is shown.
          const staying = residents.some((r) => r.tenantId === enquiry.tenantId && r.propertyId === enquiry.propertyId && (r.status ?? 'active') !== 'checked-out');
          if (staying) return (
            <div key={enquiry.id} aria-disabled="true" className="rounded-2xl border border-slate-200 bg-slate-100 p-4 text-slate-500">
              <p className="font-extrabold text-slate-600">{enquiry.tenantName} → {enquiry.propertyName}</p>
              <p className="text-xs">Already staying here. This enquiry is finished, so calling, chat and bed offers are off. They can send a new enquiry any time.</p>
              <Link href={`/owner/requests/${enquiry.id}`} className="mt-1 inline-block text-xs font-bold text-slate-600 underline">View history</Link>
            </div>
          );
          const openOffer = bedOffers.some((o) => o.status === 'pending' && o.tenantId === enquiry.tenantId && o.propertyId === enquiry.propertyId);

          return (
            <div
              key={enquiry.id}
              className="bg-white rounded-2xl border border-violet-200 p-5 sm:p-6 shadow-md space-y-4"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                {/* Left: Tenant identity & Property */}
                <div className="flex items-start gap-4">
                  <div className="relative w-16 h-16 rounded-2xl overflow-hidden bg-violet-50 flex-shrink-0">
                    <Image
                      src={enquiry.propertyImage}
                      alt={enquiry.propertyName}
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <EnquiryStatusBadge status={enquiry.status} />
                      <span className="text-[11px] text-slate-500">
                        Received: {formatDate(enquiry.createdAt)}
                      </span>
                      {enquiry.bedRequest && !openOffer && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-900">Asked for a bed</span>}
                    </div>

                    <h3 className="font-extrabold text-base text-slate-900">
                      {enquiry.tenantName} → {enquiry.propertyName}
                    </h3>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-0.5">
                      <span className="flex items-center gap-1 text-slate-700">
                        <GraduationCap className="w-3.5 h-3.5 text-sky-700" />
                        {enquiry.tenantCollege}
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1 text-slate-700">
                        <Phone className="w-3.5 h-3.5 text-sky-700" />
                        {enquiry.tenantPhone}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right: Actions */}
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  {awaiting && (
                    <>
                      <button
                        onClick={() => setSchedulingEnquiry(enquiry)}
                        className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold transition-all shadow-sm"
                      >
                        <Calendar className="w-3.5 h-3.5" />
                        <span>Schedule Visit</span>
                      </button>

                      <button
                        onClick={() => updateEnquiryStatus(enquiry.id, 'accepted')}
                        className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition-all shadow-sm"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Accept</span>
                      </button>

                      <Link href={`/owner/requests/${enquiry.id}`}
                        className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-violet-50 hover:bg-rose-50 text-slate-700 hover:text-rose-600 border border-violet-200 transition-all"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Decline</span>
                      </Link>
                    </>
                  )}

                  {hasSlot && (
                    <>
                      {!openOffer && <Link href={`/owner/bed-offers?enquiry=${enquiry.id}`} className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-sky-600 to-violet-600 text-white font-bold transition-all shadow-sm"><CheckCircle2 className="w-3.5 h-3.5" /><span>Offer a bed</span></Link>}
                      <button
                        onClick={() => setSchedulingEnquiry(enquiry)}
                        className="px-3 py-2 rounded-xl bg-violet-50 text-slate-700 hover:text-slate-900"
                      >
                        Reschedule Slot
                      </button>
                    </>
                  )}

                  {!awaiting && !openOffer && enquiry.bedRequest && <Link href={`/owner/bed-offers?enquiry=${enquiry.id}`} className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 text-white font-bold">Offer the bed they asked for</Link>}
                  <a href={`tel:${enquiry.tenantPhone.replace(/[^\d+]/g, '')}`} className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-800 font-bold"><Phone className="w-3.5 h-3.5" />Call</a>
                  <Link href={`/owner/requests/${enquiry.id}`} className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-violet-300 bg-white text-violet-800 font-bold hover:bg-violet-50">Chat &amp; details</Link>

                  {enquiry.status === 'accepted' && (
                    <button
                      onClick={() => setSchedulingEnquiry(enquiry)}
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold transition-all"
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      <span>Book In-Person Visit</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Message from Tenant */}
              <div className="bg-white/90 p-3.5 rounded-xl border border-violet-200 text-xs text-slate-700">
                <div className="flex items-center justify-between text-[10px] text-slate-500 uppercase font-bold tracking-wider mb-1">
                  <span>Tenant Message & Requirements:</span>
                  <span>Target Move-in: {enquiry.preferredMoveInDate}</span>
                </div>
                <p className="italic leading-relaxed">
                  &ldquo;{enquiry.message}&rdquo;
                </p>
                {enquiry.visitDate && (
                  <div className="mt-2 pt-2 border-t border-violet-200 text-sky-700 font-bold flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Scheduled Property Walkthrough: {enquiry.visitDate}</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Schedule Visit Modal */}
      {schedulingEnquiry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-indigo-950/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 border border-violet-200 shadow-2xl space-y-4 text-slate-900">
            <div className="flex items-center justify-between border-b border-violet-200 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-sky-700">
                  Physical Walkthrough
                </span>
                <h3 className="font-extrabold text-base text-slate-900 mt-0.5">
                  Schedule Visit with {schedulingEnquiry.tenantName}
                </h3>
              </div>
              <button
                onClick={() => setSchedulingEnquiry(null)}
                className="p-1.5 rounded-full text-slate-500 hover:text-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleScheduleVisit} className="space-y-4 text-xs">
              <p className="text-slate-500">
                Set a date and time slot for the tenant to visit <strong>{schedulingEnquiry.propertyName}</strong>:
              </p>

              <div>
                <label className="block text-slate-700 mb-1 font-bold">
                  Proposed Date & Time Slot
                </label>
                <input
                  type="text"
                  required
                  value={visitDate}
                  onChange={(e) => setVisitDate(e.target.value)}
                  placeholder="e.g. 2026-11-02 11:30 AM"
                  className="w-full p-2.5 rounded-xl border border-violet-200 bg-white text-slate-900 text-xs focus:outline-none focus:border-sky-300"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSchedulingEnquiry(null)}
                  className="px-4 py-2 rounded-xl text-slate-500 hover:text-slate-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Confirm Slot</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
