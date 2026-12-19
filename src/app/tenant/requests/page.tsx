'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useApp } from '@/context/AppContext';
import { EnquiryStatusBadge } from '@/components/enquiry/enquiryUi';
import { enquiryHistory } from '@/lib/resident';
import { formatINR, formatDate } from '@/lib/utils';
import {
  Send,
  Calendar,
  AlertCircle,
  Building,
  ArrowRight,
} from 'lucide-react';

export default function TenantRequestsPage() {
  const { enquiries, currentAccount } = useApp();
  const [tab, setTab] = React.useState<'open' | 'history'>('open');

  // Only enquiries that belong to the signed-in account. Withdrawn and closed ones are kept as history.
  const { all: tenantEnquiries, open, closed } = enquiryHistory(enquiries, currentAccount?.id);
  const shown = tab === 'open' ? open : closed;

  return (
    <div className="space-y-8 pb-16">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-full">
            Booking & Enquiry Portal
          </span>
          <span className="text-xs text-slate-500 font-semibold">
            {open.length} open · {closed.length} in history
          </span>
        </div>
        <h2 className="text-2xl font-black text-slate-900 tracking-tight">
          My Accommodation Enquiries
        </h2>
        <p className="text-xs text-slate-600">
          Track each PG enquiry, owner response and scheduled property visit
        </p>
      </div>

      <div className="rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-50 to-violet-50 p-4 sm:p-5">
        <p className="text-sm font-bold text-indigo-950">Your enquiries, organised by property</p>
        <p className="text-xs text-indigo-800 mt-1">Open an enquiry to see its status timeline, conversation with the host, visit details and the host&apos;s response.</p>
      </div>

      <div role="tablist" aria-label="Enquiry lists" className="flex w-fit gap-1 rounded-xl border border-violet-200 bg-white p-1">
        {([['open', `Open (${open.length})`], ['history', `Enquiry history (${closed.length})`]] as const).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`rounded-lg px-4 py-2 text-xs font-bold ${tab === k ? 'bg-gradient-to-r from-sky-600 to-violet-600 text-white shadow' : 'text-slate-700 hover:text-violet-700'}`}>{l}</button>
        ))}
      </div>

      {/* Enquiries List */}
      {shown.length === 0 && tenantEnquiries.length > 0 ? (
        <p className="rounded-2xl border border-dashed border-violet-200 bg-white p-8 text-center text-sm text-slate-600">{tab === 'open' ? 'No open enquiries. Closed and withdrawn ones are under Enquiry history.' : 'Nothing in your enquiry history yet.'}</p>
      ) : tenantEnquiries.length === 0 ? (
        <div className="bg-white rounded-3xl border border-violet-200 p-12 text-center space-y-4">
          <div className="w-14 h-14 rounded-full bg-violet-100 text-slate-500 flex items-center justify-center mx-auto">
            <Send className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-bold text-slate-800">No active enquiries yet</h3>
          <p className="text-xs text-slate-600 max-w-sm mx-auto">
            Browse our verified PG accommodations and click &ldquo;Send Host Enquiry&rdquo; to connect directly with property owners.
          </p>
          <Link
            href="/tenant/rooms"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-sky-600 to-violet-600 hover:from-sky-700 to-violet-700 text-white text-xs font-bold transition-all shadow-md"
          >
            <Building className="w-4 h-4" />
            <span>Discover Accommodations</span>
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {shown.map((enquiry) => {

            return (
              <div
                key={enquiry.id}
                className="bg-white rounded-2xl border border-violet-200 hover:border-indigo-200 shadow-sm p-5 sm:p-6 transition-all"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  {/* Property Image & Details */}
                  <div className="flex items-start gap-4">
                    <div className="relative w-20 h-20 rounded-2xl overflow-hidden bg-violet-100 flex-shrink-0">
                      <Image
                        src={enquiry.propertyImage}
                        alt={enquiry.propertyName}
                        fill
                        sizes="80px"
                        className="object-cover"
                      />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <EnquiryStatusBadge status={enquiry.status} tenant />
                        <span className="text-[11px] text-slate-500">
                          Sent: {formatDate(enquiry.createdAt)}
                        </span>
                      </div>

                      <h3 className="font-extrabold text-base text-slate-900">
                        {enquiry.propertyName}
                      </h3>
                      <p className="text-xs text-slate-600">
                        {enquiry.propertyLocality} • Host: <strong>{enquiry.ownerName}</strong>
                      </p>
                      <div className="text-xs font-bold text-indigo-700 mt-1">
                        {formatINR(enquiry.monthlyRent)}/mo
                      </div>
                    </div>
                  </div>

                  {/* Move-in / Visit Details & Actions */}
                  <div className="flex flex-col md:items-end gap-3 text-xs border-t md:border-t-0 pt-3 md:pt-0 border-violet-100">
                    <div className="bg-violet-50 p-2.5 rounded-xl border border-violet-100 space-y-1 md:text-right">
                      <div>
                        <span className="text-slate-500">Target Move-in:</span>{' '}
                        <strong className="font-semibold text-slate-800">
                          {enquiry.preferredMoveInDate}
                        </strong>
                      </div>
                      {enquiry.visitDate && (
                        <div className="text-indigo-700 font-bold flex items-center gap-1 md:justify-end">
                          <Calendar className="w-3.5 h-3.5" />
                          <span>Scheduled Visit: {enquiry.visitDate}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      
                      <Link
                        href={`/tenant/requests/${enquiry.id}`}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-sky-600 to-violet-600 text-white font-semibold transition-all shadow-sm"
                      >
                        <span>Open enquiry</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                      <Link
                        href={`/tenant/rooms/${enquiry.propertyId}`}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white hover:from-sky-700 to-violet-700 text-slate-900 font-semibold transition-all shadow-sm"
                      >
                        <span>View Property</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>

                {/* Sent message snippet */}
                <div className="mt-4 pt-3 border-t border-violet-100 text-xs text-slate-600 flex items-start gap-2 bg-violet-50/50 p-3 rounded-xl">
                  <AlertCircle className="w-3.5 h-3.5 text-slate-500 flex-shrink-0 mt-0.5" />
                  <span className="italic leading-relaxed">
                    &ldquo;{enquiry.message}&rdquo;
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
