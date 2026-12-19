import React from 'react';
import Link from 'next/link';
import { Building2, CalendarCheck, ClipboardList, FileText, Home, MessageSquare, Search, ShieldCheck, Star, Users, Wallet, Wrench, Building } from 'lucide-react';

type Icon = React.ComponentType<{ className?: string }>;
type Group = 'Discover' | 'Resident' | 'Operations' | 'Platform';
type Node = { name: string; sub: string; href: string; Icon: Icon; group: Group };

const GROUP_STYLE: Record<Group, string> = {
  Discover: 'border-sky-300 bg-sky-50 text-sky-900',
  Resident: 'border-violet-300 bg-violet-50 text-violet-900',
  Operations: 'border-indigo-300 bg-indigo-50 text-indigo-900',
  Platform: 'border-fuchsia-300 bg-fuchsia-50 text-fuchsia-900',
};
const GROUP_DOT: Record<Group, string> = { Discover: 'bg-sky-400', Resident: 'bg-violet-400', Operations: 'bg-indigo-300', Platform: 'bg-fuchsia-400' };

export default function PlatformFlow({ propertyId }: { propertyId?: string }) {
  const nodes: Node[] = [
    { name: 'Find Accommodation', sub: 'Search and compare PGs', href: '/tenant/rooms', Icon: Search, group: 'Discover' },
    { name: 'Smart Roommate Matching', sub: 'Explained scores', href: '/#roommate-matching', Icon: Users, group: 'Discover' },
    { name: 'Property Details', sub: 'Rooms, rent, facilities', href: propertyId ? `/tenant/rooms/${propertyId}` : '/tenant/rooms', Icon: Building, group: 'Discover' },
    { name: 'Enquiries & Visits', sub: 'Ask and book a visit', href: '/tenant/requests', Icon: CalendarCheck, group: 'Discover' },
    { name: 'Resident Dashboard', sub: 'Your stay in one place', href: '/tenant/resident', Icon: Home, group: 'Resident' },
    { name: 'Messaging', sub: 'Chat with owner or manager', href: '/tenant/resident/messages', Icon: MessageSquare, group: 'Resident' },
    { name: 'Document Management', sub: 'IDs and agreements', href: '/tenant/resident/documents', Icon: FileText, group: 'Resident' },
    { name: 'Rent & Payments', sub: 'Dues and paid amounts', href: '/tenant/resident', Icon: Wallet, group: 'Resident' },
    { name: 'Complaints & Maintenance', sub: 'Raise and track repairs', href: '/tenant/resident/complaints', Icon: Wrench, group: 'Resident' },
    { name: 'Reviews & Feedback', sub: 'Rate your stay', href: '/tenant/resident/review', Icon: Star, group: 'Resident' },
    { name: 'Owner Dashboard', sub: 'Listings and occupancy', href: '/owner/dashboard', Icon: Building2, group: 'Operations' },
    { name: 'Manager Dashboard', sub: 'Beds and residents', href: '/manager/dashboard', Icon: ClipboardList, group: 'Operations' },
    { name: 'Admin & Listing Moderation', sub: 'Verify and review reports', href: '/admin/listings', Icon: ShieldCheck, group: 'Platform' },
  ];
  const groups: Group[] = ['Discover', 'Resident', 'Operations', 'Platform'];
  const rx = 41, ry = 39;
  const pos = nodes.map((_, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / nodes.length;
    return { x: 50 + rx * Math.cos(a), y: 50 + ry * Math.sin(a) };
  });

  const NodeLink = ({ n, className = '', style }: { n: Node; className?: string; style?: React.CSSProperties }) => (
    <Link href={n.href} style={style} className={`flow-node group flex items-center gap-2 rounded-2xl border p-2.5 text-left shadow-md hover:-translate-y-0.5 hover:shadow-xl ${GROUP_STYLE[n.group]} ${className}`}>
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white shadow-sm"><n.Icon className="h-4 w-4" /></span>
      <span className="min-w-0"><b className="block text-xs leading-tight sm:text-[13px]">{n.name}</b><span className="block text-[11px] leading-tight opacity-80">{n.sub}</span></span>
    </Link>
  );

  return (
    <section id="platform-map" className="mx-auto w-full max-w-7xl scroll-mt-20 px-4 py-4 sm:px-8">
      <div className="rounded-3xl bg-gradient-to-br from-violet-700 via-indigo-600 to-sky-600 p-6 text-white shadow-2xl shadow-violet-400/30 sm:p-9">
        <p className="text-xs font-bold uppercase tracking-[0.2em]">RoomSync platform map</p>
        <h2 className="mt-2 text-3xl font-black">One connected place for every stay</h2>
        <p className="mt-2 max-w-2xl text-sm">Everything hangs off one account and one set of data. Tap any part to open it.</p>
        <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold" aria-label="Colour key">
          {groups.map((g) => <li key={g} className="flex items-center gap-1.5"><span className={`h-2.5 w-2.5 rounded-full ${GROUP_DOT[g]}`} />{g}</li>)}
        </ul>

        {/* Desktop: radial diagram */}
        <div className="relative mt-6 hidden h-[680px] lg:block">
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {pos.map((p, i) => <line key={i} x1="50" y1="50" x2={p.x} y2={p.y} stroke="rgba(255,255,255,.7)" strokeWidth="1.6" vectorEffect="non-scaling-stroke" className="flow-line" />)}
          </svg>
          <div className="absolute left-1/2 top-1/2 z-10 w-56 -translate-x-1/2 -translate-y-1/2 rounded-3xl border border-white/60 bg-white p-4 text-center text-indigo-950 shadow-2xl flow-pulse">
            <b className="text-2xl font-black">RoomSync</b>
            <span className="mt-1 block text-xs text-slate-600">Accommodation &amp; stay management</span>
          </div>
          {nodes.map((n, i) => (
            <div key={n.name} className="absolute z-10 w-48 -translate-x-1/2 -translate-y-1/2" style={{ left: `${pos[i].x}%`, top: `${pos[i].y}%` }}>
              <NodeLink n={n} className="rs-step" style={{ animationDelay: `${i * 0.07}s` }} />
            </div>
          ))}
        </div>

        {/* Mobile and tablet: centre card, connector, grouped nodes */}
        <div className="mt-6 lg:hidden">
          <div className="mx-auto w-full max-w-xs rounded-3xl border border-white/60 bg-white p-4 text-center text-indigo-950 shadow-xl flow-pulse">
            <b className="text-xl font-black">RoomSync</b>
            <span className="mt-1 block text-xs text-slate-600">Accommodation &amp; stay management</span>
          </div>
          <div aria-hidden="true" className="mx-auto h-8 w-0 border-l-2 border-dashed border-white/80" />
          <div className="grid gap-3 sm:grid-cols-2">
            {groups.map((g) => (
              <div key={g} className="rounded-2xl border border-white/30 bg-white/10 p-3">
                <h3 className="mb-2 flex items-center gap-2 text-sm font-extrabold"><span className={`h-2.5 w-2.5 rounded-full ${GROUP_DOT[g]}`} />{g}</h3>
                <ul className="space-y-2">
                  {nodes.filter((n) => n.group === g).map((n, i) => <li key={n.name}><NodeLink n={n} className="rs-step" style={{ animationDelay: `${i * 0.06}s` }} /></li>)}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
