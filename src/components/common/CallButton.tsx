'use client';

import React from 'react';
import { Phone } from 'lucide-react';
import { telHref, dialable } from '@/lib/phone';

interface Props {
  /** Visible label, for example "Call Resident". */
  label: string;
  phone?: string | null;
  /** Who is being called; used for the accessible name. */
  name?: string;
  /** "compact" hides the helper line (use it where the note is shown once nearby). */
  compact?: boolean;
  className?: string;
}

/**
 * A call button that only opens the phone app with a tel: link. RoomSync has no in-app calling,
 * and the number is a fictional demo number, so both facts are stated on the button itself.
 */
export default function CallButton({ label, phone, name, compact, className = '' }: Props) {
  const href = telHref(phone);
  const base = 'inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-colors';
  return (
    <span className={`inline-flex flex-col items-start ${className}`}>
      {href ? (
        <a href={href} aria-label={`${label}${name ? `: ${name}` : ''}. Opens your phone app. This is not in-app calling.`}
          className={`${base} border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100`}>
          <Phone className="h-3.5 w-3.5" aria-hidden="true" />{label}
        </a>
      ) : (
        <button type="button" disabled title="No dialable number is stored for this person" className={`${base} cursor-not-allowed border border-slate-200 bg-slate-100 text-slate-500`}>
          <Phone className="h-3.5 w-3.5" aria-hidden="true" />{label}
        </button>
      )}
      {!compact && (
        <span className="mt-1 text-[10px] leading-tight text-slate-600">
          {href ? <>Opens your phone app, not in-app calling. Demo number {dialable(phone) ? phone : ''}</> : 'No number on file'}
        </span>
      )}
    </span>
  );
}
