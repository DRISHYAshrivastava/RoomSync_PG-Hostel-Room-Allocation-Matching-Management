'use client';

import React, { useId, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronDown, type LucideIcon } from 'lucide-react';

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Text or count shown on the right. Counts (numbers, "3 new", "2 ready") are also summed on a collapsed group. */
  badge?: string | null;
  /** Detail pages that should keep this item highlighted, for example '/owner/requests/'. */
  prefixes?: string[];
}
export interface NavGroup { title: string; icon: LucideIcon; items: NavItem[] }

const isActive = (pathname: string, item: NavItem) => pathname === item.href || (item.prefixes ?? []).some((p) => pathname.startsWith(p));
const count = (b?: string | null) => { const m = b?.match(/^(\d+)/); return m ? Number(m[1]) : 0; };

function Group({ group, pathname, onNavigate }: { group: NavGroup; pathname: string; onNavigate?: () => void }) {
  const id = useId();
  const hasActive = group.items.some((i) => isActive(pathname, i));
  const [closed, setClosed] = useState(false);
  const open = hasActive || !closed; // the group you are in never hides
  const Icon = group.icon;
  const waiting = group.items.reduce((a, i) => a + count(i.badge), 0);
  return (
    <section aria-label={group.title} className="border-t border-white/15 pt-2 first:border-t-0 first:pt-0">
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setClosed(open && !hasActive ? true : false)}
        className="group flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-white/85 transition-colors duration-200 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70">
        <span className="flex items-center gap-1.5"><Icon className="h-3.5 w-3.5" aria-hidden />{group.title}</span>
        <span className="flex items-center gap-1.5">
          {!open && waiting > 0 && <span className="rounded-full bg-white px-1.5 py-0.5 text-[10px] font-bold normal-case text-violet-700">{waiting}</span>}
          <ChevronDown aria-hidden className={`h-3.5 w-3.5 transition-transform duration-300 ease-out motion-reduce:transition-none ${open ? '' : '-rotate-90'}`} />
        </span>
      </button>
      <div id={id} className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none ${open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
        <ul className="min-h-0 space-y-0.5 overflow-hidden" inert={!open}>
          {group.items.map((item) => {
            const I = item.icon; const active = isActive(pathname, item);
            return (
              <li key={item.label}>
                <Link href={item.href} onClick={onNavigate} aria-current={active ? 'page' : undefined}
                  className={`relative flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition-all duration-200 ease-out motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 ${active ? 'bg-white text-violet-700 shadow-md' : 'text-white hover:translate-x-0.5 hover:bg-white/20'}`}>
                  <span className="flex min-w-0 items-center gap-2.5"><I className={`h-4 w-4 shrink-0 ${active ? 'text-violet-600' : 'text-white'}`} aria-hidden /><span className="truncate">{item.label}</span></span>
                  {item.badge && <span className={`ml-2 shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${active ? 'bg-violet-100 text-violet-700' : 'bg-white text-violet-700'}`}>{item.badge}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/** The left panel: related options under one heading, separated by a line, each group can fold away. */
export default function SidebarNav({ groups, label, onNavigate }: { groups: NavGroup[]; label: string; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label={label} className="sidebar-scroll min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
      {groups.map((g) => <Group key={g.title} group={g} pathname={pathname} onNavigate={onNavigate} />)}
    </nav>
  );
}
