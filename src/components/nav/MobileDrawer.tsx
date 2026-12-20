'use client';

import React from 'react';
import { X } from 'lucide-react';

/** The phone menu. Always mounted so it can slide in and out smoothly; hidden from keyboard and screen readers while closed. */
export default function MobileDrawer({ open, onClose, label, children }: { open: boolean; onClose: () => void; label: string; children: React.ReactNode }) {
  return (
    <div className={`fixed inset-0 z-50 md:hidden ${open ? '' : 'pointer-events-none'}`}>
      <div onClick={onClose} aria-hidden className={`absolute inset-0 bg-indigo-950/50 backdrop-blur-sm transition-opacity duration-300 ease-out motion-reduce:transition-none ${open ? 'opacity-100' : 'opacity-0'}`} />
      <div role="dialog" aria-modal={open} aria-label={label} inert={!open}
        className={`relative flex h-full w-64 max-w-[85%] flex-col bg-gradient-to-b from-sky-700 via-indigo-600 to-violet-700 shadow-2xl transition-transform duration-300 ease-out motion-reduce:transition-none ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <button type="button" onClick={onClose} aria-label="Close menu" className="absolute right-3 top-3 z-10 rounded-full bg-white p-1.5 text-violet-700 transition-transform duration-200 hover:scale-105"><X className="h-5 w-5" /></button>
        {children}
      </div>
    </div>
  );
}
