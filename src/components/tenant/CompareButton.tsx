'use client';

import React from 'react';
import { Scale, Check, Plus } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { MAX_COMPARE } from '@/lib/compare';

/** A clearly labelled compare button. Shows the label, whether it is added, and how many of the allowed slots are used. */
export default function CompareButton({ propertyId, size = 'sm', className = '' }: { propertyId: string; size?: 'sm' | 'md'; className?: string }) {
  const { comparePropertyIds, toggleCompareProperty } = useApp();
  const on = comparePropertyIds.includes(propertyId);
  const full = !on && comparePropertyIds.length >= MAX_COMPARE;
  const pad = size === 'md' ? 'px-3.5 py-2.5 text-xs' : 'px-2.5 py-1.5 text-[11px]';
  return (
    <button type="button" onClick={() => toggleCompareProperty(propertyId)} aria-pressed={on}
      title={full ? `You can compare up to ${MAX_COMPARE} properties. Remove one first.` : on ? 'Remove from compare' : 'Add to compare'}
      className={`inline-flex items-center gap-1.5 rounded-full border font-bold shadow-sm transition-colors ${pad} ${
        on ? 'border-transparent bg-gradient-to-r from-sky-600 to-violet-600 text-white' : full ? 'border-slate-200 bg-slate-100 text-slate-500' : 'border-violet-300 bg-white text-violet-800 hover:bg-violet-50'} ${className}`}>
      {on ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}<Scale className="h-3.5 w-3.5" />
      <span>{on ? 'Added to compare' : full ? 'Compare full' : 'Add to compare'}</span>
      <span className="rounded-full bg-black/10 px-1.5 text-[10px]">{comparePropertyIds.length}/{MAX_COMPARE}</span>
    </button>
  );
}
