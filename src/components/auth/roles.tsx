'use client';

import React from 'react';
import { GraduationCap, ClipboardList, Building2, ShieldCheck, type LucideIcon } from 'lucide-react';
import type { UserRole } from '@/types';

export interface RoleMeta { role: UserRole; label: string; blurb: string; Icon: LucideIcon; demoEmail: string }

export const ROLES: RoleMeta[] = [
  { role: 'tenant', label: 'Tenant / Resident', blurb: 'Find a PG and roommates', Icon: GraduationCap, demoEmail: 'tenant@roomsync.com' },
  { role: 'manager', label: 'Manager', blurb: 'Run a property day to day', Icon: ClipboardList, demoEmail: 'manager@roomsync.com' },
  { role: 'owner', label: 'Owner', blurb: 'List and manage your PGs', Icon: Building2, demoEmail: 'owner@roomsync.com' },
  { role: 'admin', label: 'Admin', blurb: 'Platform team only', Icon: ShieldCheck, demoEmail: 'admin@roomsync.com' },
];

/** Big selectable blocks, one per role. Used by both the login and the create-account pages. */
export default function RoleCards({ value, onChange, roles = ROLES, label }: { value: UserRole | null; onChange: (r: UserRole) => void; roles?: RoleMeta[]; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className={`grid gap-3 ${roles.length === 3 ? "grid-cols-3" : "grid-cols-2"}`}>
      {roles.map(({ role, label: name, blurb, Icon }) => {
        const on = value === role;
        return (
          <button
            key={role}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(role)}
            className={`rounded-2xl border-2 p-3 text-left transition focus:outline-none focus:ring-2 focus:ring-violet-300 ${on ? 'border-violet-600 bg-violet-50 shadow-md shadow-violet-200' : 'border-violet-100 bg-white hover:border-violet-300'}`}
          >
            <Icon className={`mb-2 h-5 w-5 ${on ? 'text-violet-700' : 'text-slate-500'}`} />
            <p className="text-sm font-extrabold text-slate-900">{name}</p>
            <p className="mt-0.5 text-[11px] leading-snug text-slate-600">{blurb}</p>
          </button>
        );
      })}
    </div>
  );
}
