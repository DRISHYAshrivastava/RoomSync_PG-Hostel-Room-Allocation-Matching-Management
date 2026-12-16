'use client';
import React from 'react';
import { STATUS_STYLE, type RentStatus } from '@/lib/rent';
import PhotoAvatar from '@/components/common/Avatar';
import { PAY_LABEL, STAY_STYLE, stayLabel } from '@/lib/workspace';
import type { ResidentStatus } from '@/types';

export const inputCls = 'w-full rounded-xl border border-violet-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-500 focus:border-violet-500 focus:outline-none';
export const btnPrimary = 'inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-600 to-violet-600 px-4 py-2 text-xs font-bold text-white shadow hover:opacity-95 disabled:opacity-60';
export const btnGhost = 'inline-flex items-center justify-center gap-1.5 rounded-xl border border-violet-200 bg-white px-3 py-2 text-xs font-bold text-violet-800 hover:bg-violet-50 disabled:opacity-60';
export const card = 'rounded-2xl border border-violet-200 bg-white p-4';

export function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return <label className="block text-xs font-bold text-slate-800">{label}<span className="mt-1 block font-normal">{children}</span>{hint && <span className="mt-1 block text-[11px] font-normal text-slate-600">{hint}</span>}</label>;
}
export const PayBadge = ({ s }: { s: RentStatus }) => <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${STATUS_STYLE[s]}`}>{PAY_LABEL[s]}</span>;
export const StayBadge = ({ s }: { s?: ResidentStatus }) => <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${STAY_STYLE[s ?? 'active']}`}>{stayLabel(s)}</span>;
export function Stat({ label, value, sub }: { label: string; value: React.ReactNode; sub?: string }) {
  return <div className={card}><p className="text-xs text-slate-600">{label}</p><p className="mt-1 text-xl font-black text-slate-900">{value}</p>{sub && <p className="text-[11px] text-slate-600">{sub}</p>}</div>;
}
export function Avatar({ name, size = 'h-12 w-12 text-sm', avatarRef }: { name: string; size?: string; avatarRef?: string }) {
  // Profile photo when the person has uploaded one, otherwise initials.
  return <PhotoAvatar name={name} avatarRef={avatarRef} size={size} />;
}
export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-xl border border-dashed border-violet-200 bg-white p-6 text-center text-sm text-slate-600">{children}</p>;
}
export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-indigo-950/50 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
      <div className={`flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl ${wide ? 'max-w-2xl' : 'max-w-md'}`} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-violet-100 px-4 py-3">
          <h2 className="text-sm font-extrabold text-slate-900">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg px-2 py-1 text-sm font-bold text-slate-600 hover:bg-slate-100">✕</button>
        </div>
        <div className="overflow-y-auto p-4">{children}</div>
      </div>
    </div>
  );
}
