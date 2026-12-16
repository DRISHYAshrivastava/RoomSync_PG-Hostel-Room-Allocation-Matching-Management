'use client';
import EnquiryChat from '@/components/trust/EnquiryChat';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useApp } from '@/context/AppContext';
import { EnquiryStatus } from '@/types';
import { formatINR, formatDate } from '@/lib/utils';
import {
  Send,
  Clock,
  CheckCircle2,
  XCircle,
  Calendar,
  AlertCircle,
  Building,
  ArrowRight,
  Trash2,
} from 'lucide-react';

export default function TenantRequestsPage() {
  const { enquiries, cancelEnquiry, tenantProfile } = useApp();

  // Tenant's enquiries
  const tenantEnquiries = enquiries.filter(
    (e) => e.tenantId === tenantProfile.id || e.tenantName === tenantProfile.name
  );

  const getStatusBadge = (status: EnquiryStatus) => {
    switch (status) {
      case 'visit-scheduled':
        return {
          bg: 'bg-indigo-50 text-indigo-700 border-indigo-200',
          icon: Calendar,
          label: 'Visit Scheduled',
        };
      case 'accepted':
        return {
          bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          icon: CheckCircle2,
          label: 'Host Accepted',
        };
      case 'rejected':
        return {
          bg: 'bg-rose-50 text-rose-700 border-rose-200',
          icon: XCircle,
          label: 'Declined',
        };
      case 'completed':
        return {
          bg: 'bg-sky-50 text-sky-700 border-sky-200',
          icon: CheckCircle2,
          label: 'Bed Allocated',
        };
      default:
        return {
          bg: 'bg-amber-50 text-amber-700 border-amber-200',
          icon: Clock,
          label: 'Pending Owner Review',
        };
    }
  };

  return (
    <div className="space-y-8 pb-16">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-full">
            Booking & Enquiry Portal
          </span>
          <span className="text-xs text-slate-500 font-semibold">
            {tenantEnquiries.length} Enquiries Tracked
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
        <p className="text-xs text-indigo-800 mt-1">Open an enquiry below to review its property details, current status and visit information.</p>
      </div>

      {/* Enquiries List */}
      {tenantEnquiries.length === 0 ? (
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
          {tenantEnquiries.map((enquiry) => {
            const statusInfo = getStatusBadge(enquiry.status);
            const StatusIcon = statusInfo.icon;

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
                        <span
                          className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border flex items-center gap-1 ${statusInfo.bg}`}
                        >
                          <StatusIcon className="w-3 h-3" />
                          <span>{statusInfo.label}</span>
                        </span>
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
                      {enquiry.status === 'pending' && (
                        <button
                          onClick={() => {
                            if (window.confirm('Cancel this enquiry?')) {
                              cancelEnquiry(enquiry.id);
                            }
                          }}
                          className="flex items-center gap-1 text-slate-600 hover:text-rose-600 px-3 py-1.5 rounded-xl hover:bg-rose-50 transition-colors"
                          title="Cancel pending enquiry"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Cancel</span>
                        </button>
                      )}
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
<EnquiryChat id={enquiry.id} propertyId={enquiry.propertyId} tenantId={enquiry.tenantId} />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
