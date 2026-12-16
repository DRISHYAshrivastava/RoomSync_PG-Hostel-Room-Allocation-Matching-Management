'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/common/Navbar';
import Footer from '@/components/common/Footer';
import { useApp } from '@/context/AppContext';
import { formatINR } from '@/lib/utils';
import { ArrowRight, Bell, CalendarCheck, Check, FileText, Heart, MapPin, Search, ShieldCheck, Sparkles, Wrench, BedDouble, Users, ClipboardList, Star, Scale, Building2, KeyRound } from 'lucide-react';

const card = 'rounded-2xl border border-violet-200 bg-white p-3 shadow-lg shadow-violet-300/50 text-slate-900';
const primary = 'inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-violet-500/30 hover:-translate-y-0.5 hover:shadow-xl';
const secondary = 'inline-flex items-center gap-2 rounded-xl border border-violet-300 bg-white px-6 py-3 text-sm font-bold text-slate-800 hover:-translate-y-0.5 hover:border-violet-500';

/* Starts child animations once the block scrolls into view. */
function Reveal({ className = '', children }: { className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.classList.add('rs-wait');
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { el.classList.replace('rs-wait', 'rs-on'); io.disconnect(); }
    }, { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} className={className}>{children}</div>;
}

const Item = ({ i, className = '', children }: { i: number; className?: string; children: React.ReactNode }) => (
  <div className={`rs-item ${className}`} style={{ animationDelay: `${i * 0.35}s` }}>{children}</div>
);

const Person = ({ name, note }: { name: string; note: string }) => (
  <div className={`${card} flex items-center gap-2`}>
    <span className="grid h-9 w-9 place-items-center rounded-full bg-violet-600 text-sm font-bold text-white">{name[0]}</span>
    <span className="text-xs"><b className="block">{name}</b>{note}</span>
  </div>
);

function Match() {
  return (
    <div className="space-y-2">
      <Item i={0}><Person name="Aarav" note="Sleeps 11 pm, vegetarian" /></Item>
      <Item i={2} className="flex items-center gap-2 text-xs font-bold text-violet-600">
        <span className="rs-line h-0.5 flex-1 bg-violet-500" />92% compatible<span className="rs-line h-0.5 flex-1 bg-violet-500" />
      </Item>
      <Item i={1}><Person name="Kabir" note="Sleeps 11:30 pm, vegetarian" /></Item>
      <Item i={3} className="text-xs text-slate-600">Sleep, food and cleanliness align. Social habits differ slightly.</Item>
    </div>
  );
}

function Chat() {
  return (
    <div className="space-y-2 text-xs">
      <Item i={0} className="ml-auto w-fit rounded-2xl bg-blue-600 px-3 py-2 text-white">Is a bed free from January?</Item>
      <Item i={1} className="w-fit rounded-2xl bg-violet-100 px-3 py-2 text-slate-700">Yes. Would you like to visit?</Item>
      <Item i={2} className="ml-auto w-fit rounded-2xl bg-blue-600 px-3 py-2 text-white">Saturday works.</Item>
      <Item i={3} className={`${card} flex items-center gap-2 font-bold`}><CalendarCheck className="h-4 w-4 text-emerald-700" />Visit confirmed: Sat, 11:00 am</Item>
    </div>
  );
}

function Stay() {
  return (
    <div className="space-y-2 text-xs">
      <Item i={0} className={card}><b className="block">Your PG: Room 204, Bed B</b>Roommate: Kabir. Staying since August.</Item>
      <Item i={1} className={`${card} flex items-center gap-2`}><FileText className="h-4 w-4 text-blue-600" />Rent agreement and ID proof</Item>
      <Item i={2} className={`${card} flex items-center gap-2`}><Wrench className="h-4 w-4 text-violet-600" />Fan repair: in progress</Item>
    </div>
  );
}

/* [action, what happens, sample screen rows] */
const GUIDES = {
  Manager: [
    ['Check the property', 'Open your assigned PG and see what needs attention.', ['2 open complaints', '3 vacant beds']],
    ['Allocate beds', 'Place a resident in a vacant bed.', ['Room 102, Bed A: vacant', 'Suggested: 92% roommate fit']],
    ['Resolve complaints', 'Update each complaint as work moves ahead.', ['Fan repair: assigned', 'Water leak: new']],
  ],
  Owner: [
    ['Add your PG', 'List rooms, rent, facilities and photos.', ['Rent: ₹8,500 per month', 'Wi-Fi, meals, laundry']],
    ['Handle enquiries', 'Review requests from people who want to stay.', ['New enquiry: Aarav', 'Visit: Saturday, 11 am']],
    ['Manage your team', 'Add managers and give them a property.', ['Manager: Green Nest PG', 'Status: active']],
    ['Watch occupancy', 'See residents, vacant beds and complaints.', ['3 beds free', '2 complaints open']],
  ],
} as const;
const TR = 'Tenant / Resident' as const;
type Role = typeof TR | keyof typeof GUIDES;

/* Stage 2 of the single Tenant / Resident journey: living in the PG. [action, what happens, sample rows] */
const LIVING: [string, string, readonly string[]][] = [
  ['See your stay', 'Your PG, room, bed and roommate on one screen.', ['Room 204, Bed B', 'Roommate: Kabir']],
  ['Keep your documents', 'Upload your ID, download the rental agreement and see what is verified.', ['Aadhaar (last 4: 4821): verified', 'Rental agreement: ready to download']],
  ['Raise a complaint', 'Describe the problem and send it to management.', ['Category: Electrical', 'Fan not working']],
  ['Track and review', 'Follow the repair, then rate your stay.', ['Fan repair: in progress', 'Your rating: 4 of 5']],
];

function MatchBars() {
  const rows: [string, number][] = [['Sleep schedule', 95], ['Cleanliness', 90], ['Food habits', 100], ['Noise comfort', 78], ['Social style', 84]];
  return (
    <div className="space-y-3">
      {rows.map(([label, v], i) => (
        <div key={label}>
          <div className="mb-1 flex justify-between text-xs font-bold text-white"><span>{label}</span><span className="text-violet-200">{v}%</span></div>
          <div className="h-2 overflow-hidden rounded-full bg-white/15"><div className="occ-bar h-full rounded-full bg-gradient-to-r from-sky-400 to-violet-400" style={{ width: `${v}%`, animationDelay: `${i * 0.12}s` }} /></div>
        </div>
      ))}
    </div>
  );
}

export default function LandingPage() {
  const { properties } = useApp();
  const [role, setRole] = useState<Role>(TR);
  const [step, setStep] = useState(0);
  const freeBeds = properties.reduce((a, p) => a + p.availableBeds, 0);
  const areas = new Set(properties.map((p) => p.locality)).size;
  const facilities = [
    [Search, 'PG search', 'Filter stays by budget, sharing type and facilities.'],
    [Scale, 'Compare PGs', 'Put up to three properties side by side.'],
    [Users, 'Roommate matching', 'Compatibility scores with clear reasons.'],
    [CalendarCheck, 'Enquiries and visits', 'Send requests and follow their status.'],
    [BedDouble, 'Rooms and beds', 'See what is vacant and allocate beds.'],
    [FileText, 'Document vault', 'Upload IDs, download agreements, track verification.'],
    [Wrench, 'Complaints', 'Raise, assign and track maintenance.'],
    [Star, 'Reviews', 'Residents rate the places they live in.'],
  ] as const;

  const listings = (
    <div className="space-y-2">
      <Item i={0} className={`${card} flex items-center gap-2 text-xs`}><Search className="h-4 w-4" />PGs in Chandigarh, under ₹12,000</Item>
      {properties.slice(0, 2).map((p, i) => (
        <Item key={p.id} i={i + 1} className={`${card} flex gap-3 text-xs`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.images[0]} alt="" className="h-14 w-14 rounded-lg object-cover" />
          <span className="min-w-0 flex-1"><b className="block truncate">{p.name}</b>{p.locality}<span className="block">{formatINR(p.monthlyRent)}/mo, {p.availableBeds} beds free</span></span>
          <Heart className="h-4 w-4 text-violet-600" />
        </Item>
      ))}
    </div>
  );

  const features = [
    { title: 'Discover your accommodation', text: 'Compare rent, facilities, reviews and free beds, then save your favourites.', view: listings, span: 'lg:col-span-3' },
    { title: 'Find a compatible roommate', text: 'See sleep, food and lifestyle fit, with the reasons behind each score.', view: <Match />, span: 'lg:col-span-2' },
    { title: 'Connect with PG owners', text: 'Ask questions, get replies and schedule visits with owners and managers.', view: <Chat />, span: 'lg:col-span-2' },
    { title: 'Manage your stay', text: 'Room details, documents, complaints and stay history in one place.', view: <Stay />, span: 'lg:col-span-3' },
  ];
  const steps = [
    ['Explore PGs', 'Search by location and filter by rent and availability.', listings],
    ['Find your match', 'Compare routines and preferences before you share a room.', <Match key="m" />],
    ['Connect and visit', 'Send an enquiry and fix a visit date.', <Chat key="c" />],
    ['Move in and manage', 'Keep your stay organised from day one.', <Stay key="s" />],
  ] as const;

  const roleIcon = { [TR]: KeyRound, Manager: ClipboardList, Owner: Building2 } as const;
  const dot = 'absolute left-0 top-0 grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-sky-500 to-violet-600 text-sm font-black text-white shadow-lg shadow-violet-900/40 ring-4 ring-indigo-950';
  const panel = 'min-w-0 space-y-2 rounded-3xl border border-white/40 bg-gradient-to-br from-white to-violet-100 p-5 text-slate-900 shadow-xl shadow-indigo-950/40';

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-transparent text-slate-900">
      <Navbar />
      <main className="flex-1 space-y-20 sm:space-y-28">
        {/* HERO */}
        <section className="relative mx-auto grid w-full max-w-7xl items-center gap-12 px-4 pt-12 sm:px-8 lg:grid-cols-2 lg:pt-20">
          <div aria-hidden="true" className="pointer-events-none absolute -left-24 -top-10 h-72 w-72 rounded-full bg-violet-400/30 blur-3xl animate-float-soft" />
          <div aria-hidden="true" className="pointer-events-none absolute right-0 top-24 h-64 w-64 rounded-full bg-sky-400/30 blur-3xl animate-float-soft" style={{ animationDelay: '-2s' }} />
          <div className="relative space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-violet-300 bg-white/80 px-3 py-1 text-xs font-bold text-violet-700"><Sparkles className="h-3.5 w-3.5" /> AI-powered roommate matching</span>
            <h1 className="text-5xl font-black leading-[1.05] tracking-tight sm:text-6xl">Find Your Space.<br /><span className="bg-gradient-to-r from-blue-600 via-violet-600 to-fuchsia-500 bg-clip-text text-transparent">Find Your People.</span></h1>
            <p className="max-w-lg text-lg text-slate-600">Discover the right PG, connect with compatible roommates and manage your whole stay, from first search to checkout, in one place.</p>
            <div className="flex flex-wrap gap-3">
              <Link href="/tenant/rooms" className={primary}>Explore Accommodations <ArrowRight className="h-4 w-4" /></Link>
              <Link href="/onboarding" className={secondary}>Get Started</Link>
            </div>
            <ul className="flex flex-wrap gap-x-5 gap-y-2 pt-2 text-xs font-semibold text-slate-600">
              {['Explainable match scores', 'Verified listings', 'Documents & rent in one place'].map((t) => <li key={t} className="flex items-center gap-1.5"><Check className="h-4 w-4 text-emerald-600" />{t}</li>)}
            </ul>
          </div>
          <div className="rs-on relative grid items-center gap-4 rounded-3xl border border-white/60 bg-white/50 p-4 shadow-2xl shadow-violet-300/40 backdrop-blur sm:grid-cols-2 sm:p-6" aria-label="Preview of RoomSync screens">
            <div className="rs-float space-y-2">{listings}<div className="flex items-center gap-1 text-xs font-bold"><MapPin className="h-4 w-4 text-blue-600" />Near Panjab University</div></div>
            <div className="rs-float space-y-3" style={{ animationDelay: '-3s' }}><Match /><div className={`${card} flex items-center gap-2 text-xs`}><Bell className="h-4 w-4 text-violet-600" />Owner replied to your enquiry</div></div>
          </div>
        </section>

        {/* LIVE NUMBERS from the shared data */}
        <section className="mx-auto w-full max-w-7xl px-4 sm:px-8" aria-label="RoomSync at a glance">
          <div className="grid grid-cols-2 gap-3 rounded-3xl border border-violet-200 bg-white/80 p-4 shadow-lg shadow-violet-200/50 backdrop-blur sm:grid-cols-4 sm:p-6">
            {[[properties.length, 'PG listings'], [freeBeds, 'beds free right now'], [areas, 'localities covered'], [5, 'lifestyle traits matched']].map(([n, l]) => (
              <div key={l as string} className="text-center"><b className="bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-3xl font-black text-transparent sm:text-4xl">{n}</b><span className="block text-xs font-semibold text-slate-600">{l}</span></div>
            ))}
          </div>
        </section>

        {/* FEATURES */}
        <section className="mx-auto w-full max-w-7xl px-4 sm:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-violet-600">Features</p>
          <h2 className="mt-1 text-3xl font-black sm:text-4xl">Everything You Need for a Better Stay</h2>
          <p className="mt-2 max-w-xl text-slate-600">RoomSync takes you from searching for a PG to settling in and living there.</p>
          <div className="mt-8 grid gap-5 lg:grid-cols-5">
            {features.map((f) => (
              <Reveal key={f.title} className={`${f.span} grid content-between gap-5 rounded-3xl border border-violet-200 bg-white p-6 hover:-translate-y-1 hover:shadow-xl hover:shadow-violet-200/60`}>
                <div><h3 className="text-xl font-extrabold">{f.title}</h3><p className="mt-1 text-sm text-slate-600">{f.text}</p></div>
                <div className="min-w-0 rounded-2xl bg-gradient-to-br from-blue-500/10 to-violet-500/15 p-4">{f.view}</div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* AI SPOTLIGHT */}
        <section className="mx-auto w-full max-w-7xl px-4 sm:px-8">
          <Reveal className="grid items-center gap-8 overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-950 via-violet-900 to-indigo-900 p-6 text-white shadow-2xl shadow-violet-400/30 sm:p-10 lg:grid-cols-2">
            <div className="space-y-4">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-violet-100"><Sparkles className="h-3.5 w-3.5" /> The RoomSync AI</span>
              <h2 className="text-3xl font-black sm:text-4xl">Roommates who actually fit your routine</h2>
              <p className="text-violet-100">Every match is scored on sleep, food, cleanliness, noise and social habits, and you always see the reasons behind the number. Owners and managers use the same scores to place new residents next to the right roommate.</p>
              <ul className="space-y-2 text-sm text-violet-50">
                {['Explainable scores, never a black box', 'Used when you search and when beds are allocated', 'Your preferences stay private to you'].map((t) => <li key={t} className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 shrink-0 text-sky-300" />{t}</li>)}
              </ul>
            </div>
            <div className="space-y-4 rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur">
              <div className="flex items-center justify-between"><b>Aarav &amp; Kabir</b><span className="rounded-full bg-emerald-400/20 px-3 py-1 text-xs font-extrabold text-emerald-200">92% compatible</span></div>
              <MatchBars />
            </div>
          </Reveal>
        </section>

        {/* HOW IT WORKS */}
        <section id="how-it-works" className="mx-auto w-full max-w-7xl scroll-mt-20 px-4 sm:px-8">
          <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-950 via-violet-900 to-indigo-900 px-5 py-12 text-white shadow-2xl shadow-violet-400/30 sm:px-10 sm:py-16">
            <div className="mx-auto max-w-5xl space-y-12">
              <div className="space-y-5 text-center">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-sky-300">How it works</p>
                <h2 className="text-3xl font-black sm:text-5xl">One platform, three ways in</h2>
                <p className="mx-auto max-w-xl text-violet-100">Pick your role to see exactly what RoomSync does for you. Tenants and residents are the same person at different stages, so they share one journey.</p>
                <div className="inline-flex flex-wrap justify-center gap-1 rounded-full bg-white/10 p-1" role="group" aria-label="Choose your role">
                  {([TR, 'Manager', 'Owner'] as const).map((r) => {
                    const Icon = roleIcon[r];
                    return (
                      <button key={r} aria-pressed={role === r} onClick={() => { setRole(r); setStep(0); }}
                        className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold ${role === r ? 'bg-white text-indigo-950 shadow-lg' : 'text-white hover:bg-white/15'}`}><Icon className="h-4 w-4" />{r}</button>
                    );
                  })}
                </div>
              </div>

              {role === TR ? (
                <div className="space-y-10">
                  <div className="flex flex-wrap items-center justify-center gap-3 text-sm font-bold" aria-label="Journey: find a PG, then live in it">
                    <span className="rounded-full bg-sky-400 px-4 py-1.5 text-indigo-950">Stage 1 · Find your PG</span>
                    <svg width="56" height="8" aria-hidden="true"><line x1="0" y1="4" x2="56" y2="4" stroke="#c4b5fd" strokeWidth="2" className="flow-line" /></svg>
                    <span className="rounded-full bg-violet-300 px-4 py-1.5 text-indigo-950">Stage 2 · Live in your PG</span>
                  </div>
                  <div className="relative space-y-12">
                    <div aria-hidden="true" className="absolute bottom-0 left-5 top-2 w-px bg-gradient-to-b from-sky-400 via-violet-400 to-fuchsia-400/60" />
                    {steps.map(([title, text, view], i) => (
                      <Reveal key={title} className="relative pl-14">
                        <span className={dot}>{i + 1}</span>
                        <div className="grid items-center gap-5 md:grid-cols-2">
                          <div><h3 className="text-2xl font-extrabold text-white">{title}</h3><p className="mt-2 text-violet-100">{text}</p></div>
                          <div className={panel}>{view}</div>
                        </div>
                      </Reveal>
                    ))}
                    <p className="relative pl-14 text-sm font-bold uppercase tracking-widest text-violet-200">Stage 2 · Once you move in, the same account becomes your resident space</p>
                    {LIVING.map(([title, text, rows], i) => (
                      <Reveal key={title} className="relative pl-14">
                        <span className={dot}>{steps.length + i + 1}</span>
                        <div className="grid items-center gap-5 md:grid-cols-2">
                          <div><h3 className="text-2xl font-extrabold text-white">{title}</h3><p className="mt-2 text-violet-100">{text}</p></div>
                          <div className={panel}>{rows.map((row, j) => <Item key={row} i={j} className={`${card} text-sm`}>{row}</Item>)}</div>
                        </div>
                      </Reveal>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="grid gap-6 md:grid-cols-2">
                  <div className="space-y-2">
                    {GUIDES[role].map(([title, text], i) => (
                      <button key={title} aria-pressed={step === i} onClick={() => setStep(i)}
                        className={`block w-full rounded-2xl border p-4 text-left ${step === i ? 'border-white bg-white text-indigo-950 shadow-xl' : 'border-white/20 bg-white/5 text-white hover:bg-white/15'}`}>
                        <b className="flex items-center gap-2"><span className={`grid h-6 w-6 place-items-center rounded-full text-xs ${step === i ? 'bg-violet-600 text-white' : 'bg-white/20'}`}>{i + 1}</span>{title}</b>
                        <span className={`mt-1 block text-sm ${step === i ? 'text-slate-700' : 'text-violet-100'}`}>{text}</span>
                      </button>
                    ))}
                  </div>
                  <div key={role + step} className="rs-on overflow-hidden rounded-3xl border border-white/20 bg-white/10 backdrop-blur">
                    {properties.length > 1 && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={properties[role === 'Manager' ? 1 : 0].images[0]} alt="" className="h-48 w-full object-cover" />
                    )}
                    <div className="space-y-2 p-5">
                      <b className="block text-slate-900">{GUIDES[role][step][0]}</b>
                      {GUIDES[role][step][2].map((row, i) => <Item key={row} i={i} className={`${card} text-sm`}>{row}</Item>)}
                      <p className="text-xs text-slate-500">Sample screen</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* FACILITIES */}
        <section className="mx-auto w-full max-w-7xl px-4 sm:px-8">
          <h2 className="text-3xl font-black sm:text-4xl">One platform, every part of PG life</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {facilities.map(([Icon, name, info]) => (
              <div key={name} className="group rounded-2xl border border-violet-200 bg-white p-5 transition hover:-translate-y-1 hover:border-violet-400 hover:shadow-xl hover:shadow-violet-200/60">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-sky-500 to-violet-600 text-white"><Icon className="h-5 w-5 transition-transform group-hover:scale-110" /></span>
                <h3 className="mt-4 font-extrabold">{name}</h3>
                <p className="mt-1 text-sm text-slate-600">{info}</p>
              </div>
            ))}
          </div>
        </section>

        {/* PLATFORM MAP */}
        <section className="mx-auto w-full max-w-7xl px-4 py-4 sm:px-8">
          <div className="rounded-3xl bg-gradient-to-br from-violet-700 via-indigo-600 to-sky-600 p-6 text-white shadow-2xl shadow-violet-400/30 sm:p-9">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-white">RoomSync platform map</p>
            <h2 className="mt-2 text-3xl font-black">One connected place for every stay</h2>
            <p className="mt-2 max-w-2xl text-sm text-white">A shared journey connects accommodation discovery, residents and property operations.</p>
            <div className="mx-auto mt-8 max-w-sm rounded-2xl border border-white/40 bg-white/20 p-4 text-center">
              <b className="text-xl">RoomSync</b><span className="mt-1 block text-xs text-white">Accommodation &amp; stay management</span>
            </div>
            <div className="mx-auto h-7 w-px bg-white/60" />
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ['Discover', 'Find accommodation', 'Smart roommate matching', 'Property details', 'Enquiries & visits'],
                ['Tenant / Resident', 'One account, two stages', 'Messaging & documents', 'Rent & payments', 'Complaints & reviews'],
                ['Operations', 'Owner dashboard', 'Manager dashboard', 'Rooms & bed allocation', 'Resident management'],
                ['Platform', 'Admin dashboard', 'Listing moderation', 'Account administration', 'Shared notifications'],
              ].map(([group, ...items]) => <div key={group} className="rounded-2xl border border-white/30 bg-white/15 p-4"><h3 className="font-extrabold text-white">{group}</h3><ul className="mt-3 space-y-2">{items.map((item) => <li key={item} className="rounded-lg bg-white px-3 py-2 text-xs font-semibold text-slate-800">{item}</li>)}</ul></div>)}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="mx-auto w-full max-w-7xl px-4 pb-20 sm:px-8">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-violet-700 to-indigo-900 px-6 py-14 text-center text-white shadow-2xl shadow-violet-400/30">
            <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-sky-400/30 blur-3xl" />
            <h2 className="relative text-3xl font-black sm:text-4xl">Your Next Stay Starts Here.</h2>
            <p className="relative mx-auto mt-3 max-w-md text-violet-100">Find a place that feels right and people you feel comfortable living with.</p>
            <div className="relative mt-6 flex flex-wrap justify-center gap-3">
              <Link href="/onboarding" className={secondary}>Get Started</Link>
              <Link href="/tenant/rooms" className="inline-flex items-center gap-2 rounded-xl border border-white/50 bg-white/10 px-6 py-3 text-sm font-bold text-white hover:bg-white/20">Explore PGs</Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
