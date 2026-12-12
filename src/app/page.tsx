'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/common/Navbar';
import Footer from '@/components/common/Footer';
import { useApp } from '@/context/AppContext';
import { formatINR } from '@/lib/utils';
import { Bell, CalendarCheck, FileText, Heart, MapPin, Search, Wrench, BedDouble, Users, ClipboardList, Star, Scale } from 'lucide-react';

const card = 'rounded-2xl border border-violet-200 bg-white p-3 shadow-lg shadow-violet-300/50 text-slate-900';
const primary = 'rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-6 py-3 text-sm font-bold text-white hover:-translate-y-0.5';
const secondary = 'rounded-xl border border-violet-300 bg-white px-6 py-3 text-sm font-bold text-slate-800 hover:-translate-y-0.5';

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
  Resident: [
    ['See your stay', 'Your PG, room, bed and roommate on one screen.', ['Room 204, Bed B', 'Roommate: Kabir']],
    ['Raise a complaint', 'Describe the problem and send it to management.', ['Category: Electrical', 'Fan not working']],
    ['Track and review', 'Follow the repair, then rate your stay.', ['Fan repair: in progress', 'Your rating: 4 of 5']],
  ],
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
type Role = 'Tenant' | keyof typeof GUIDES;

export default function LandingPage() {
  const { properties } = useApp();
  const [role, setRole] = useState<Role>('Tenant');
  const [step, setStep] = useState(0);
  const facilities = [
    [Search, 'PG search', 'Filter stays by budget, sharing type and facilities.'],
    [Scale, 'Compare PGs', 'Put up to three properties side by side.'],
    [Users, 'Roommate matching', 'Compatibility scores with clear reasons.'],
    [CalendarCheck, 'Enquiries and visits', 'Send requests and follow their status.'],
    [BedDouble, 'Rooms and beds', 'See what is vacant and allocate beds.'],
    [ClipboardList, 'Resident records', 'Keep stay details together.'],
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

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-transparent text-slate-900">
      <Navbar />
      <main className="flex-1 space-y-20 sm:space-y-28">
        <section className="mx-auto grid w-full max-w-7xl items-center gap-12 px-4 pt-12 sm:px-8 lg:grid-cols-2 lg:pt-20">
          <div className="space-y-6">
            <h1 className="text-5xl font-black leading-[1.05] tracking-tight sm:text-6xl">Find Your Space.<br />Find Your People.</h1>
            <p className="max-w-lg text-lg text-slate-600">Discover the right PG, connect with compatible roommates and make your accommodation journey simpler with RoomSync.</p>
            <div className="flex flex-wrap gap-3">
              <Link href="/tenant/rooms" className={primary}>Explore Accommodations</Link>
              <Link href="/onboarding" className={secondary}>Get Started</Link>
            </div>
          </div>
          <div className="rs-on grid items-center gap-4 rounded-3xl bg-gradient-to-br from-blue-500/15 to-violet-500/20 p-4 sm:grid-cols-2 sm:p-6" aria-label="Preview of RoomSync screens">
            <div className="rs-float space-y-2">{listings}<div className="flex items-center gap-1 text-xs font-bold"><MapPin className="h-4 w-4 text-blue-600" />Near Panjab University</div></div>
            <div className="rs-float space-y-3" style={{ animationDelay: '-3s' }}><Match /><div className={`${card} flex items-center gap-2 text-xs`}><Bell className="h-4 w-4 text-violet-600" />Owner replied to your enquiry</div></div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-7xl px-4 sm:px-8">
          <h2 className="text-3xl font-black sm:text-4xl">Everything You Need for a Better Stay</h2>
          <p className="mt-2 max-w-xl text-slate-600">RoomSync takes you from searching for a PG to settling in and living there.</p>
          <div className="mt-8 grid gap-5 lg:grid-cols-5">
            {features.map((f) => (
              <Reveal key={f.title} className={`${f.span} grid content-between gap-5 rounded-3xl border border-violet-200 bg-white p-6 hover:-translate-y-1 hover:shadow-xl`}>
                <div><h3 className="text-xl font-extrabold">{f.title}</h3><p className="mt-1 text-sm text-slate-600">{f.text}</p></div>
                <div className="min-w-0 rounded-2xl bg-gradient-to-br from-blue-500/10 to-violet-500/10 p-4">{f.view}</div>
              </Reveal>
            ))}
          </div>
        </section>

        <section id="how-it-works" className="scroll-mt-20 bg-white px-4 py-16 text-slate-900 sm:px-8">
          <div className="mx-auto max-w-5xl space-y-14">
            <div className="space-y-5">
              <h2 className="text-3xl font-black sm:text-4xl">How It Works</h2>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Choose your role">
                {(['Tenant', 'Resident', 'Manager', 'Owner'] as const).map((r) => (
                  <button key={r} aria-pressed={role === r} onClick={() => { setRole(r); setStep(0); }} className={`rounded-full px-5 py-2 text-sm font-bold ${role === r ? 'bg-gradient-to-r from-blue-600 to-violet-600' : 'border border-violet-200 hover:bg-white/80'}`}>{r}</button>
                ))}
              </div>
            </div>
            {role === 'Tenant' ? (
              <div className="space-y-14">
            {steps.map(([title, text, view], i) => (
              <Reveal key={title} className="grid items-center gap-6 md:grid-cols-2">
                <div className={i % 2 ? 'md:order-2' : ''}><h3 className="text-2xl font-extrabold">{i + 1}. {title}</h3><p className="mt-2 text-slate-700">{text}</p></div>
                <div className="min-w-0 rounded-3xl border border-white/30 bg-gradient-to-br from-blue-600/30 to-violet-600/30 p-5">{view}</div>
              </Reveal>
            ))}
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-2">
                  {GUIDES[role].map(([title, text], i) => (
                    <button key={title} aria-pressed={step === i} onClick={() => setStep(i)} className={`block w-full rounded-2xl border p-4 text-left ${step === i ? 'border-violet-400 bg-white/80' : 'border-violet-200 hover:bg-white/80'}`}>
                      <b className="block">{i + 1}. {title}</b><span className="text-sm text-slate-700">{text}</span>
                    </button>
                  ))}
                </div>
                <div key={role + step} className="rs-on overflow-hidden rounded-3xl border border-white/30 bg-gradient-to-br from-blue-600/30 to-violet-600/30">
                  {properties.length > 1 && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={properties[role === 'Manager' ? 1 : 0].images[0]} alt="" className="h-48 w-full object-cover" />
                  )}
                  <div className="space-y-2 p-5">
                    <b className="block">{GUIDES[role][step][0]}</b>
                    {GUIDES[role][step][2].map((row, i) => <Item key={row} i={i} className={`${card} text-sm`}>{row}</Item>)}
                    <p className="text-xs text-white/85">Sample screen</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        <section className="mx-auto w-full max-w-7xl px-4 sm:px-8">
          <h2 className="text-3xl font-black sm:text-4xl">One platform, every part of PG life</h2>
          <div className="mt-8 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
            {facilities.map(([Icon, name, info]) => (
              <div key={name} className="group border-t-2 border-violet-300 pt-4 hover:border-violet-600">
                <Icon className="h-6 w-6 text-violet-600 transition-transform group-hover:-translate-y-1" />
                <h3 className="mt-3 font-extrabold">{name}</h3>
                <p className="mt-1 text-sm text-slate-600">{info}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-8">
          <div className="rounded-3xl border border-violet-300/20 bg-gradient-to-br from-violet-700 via-indigo-600 to-sky-600 p-6 sm:p-9 text-white">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/90">RoomSync platform map</p>
            <h2 className="mt-2 text-3xl font-black">One connected place for every stay</h2>
            <p className="mt-2 max-w-2xl text-sm text-white/85">A shared journey connects accommodation discovery, residents and property operations.</p>
            <div className="mx-auto mt-8 max-w-sm rounded-2xl border border-violet-300/40 bg-violet-500/20 p-4 text-center">
              <b className="text-xl">RoomSync</b><span className="mt-1 block text-xs text-white/90">Accommodation & stay management</span>
            </div>
            <div className="mx-auto h-7 w-px bg-violet-300/60" />
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ['Discover', 'Find accommodation', 'Smart roommate matching', 'Property details', 'Enquiries & visits'],
                ['Resident', 'Resident dashboard', 'Messaging & documents', 'Rent & payments', 'Complaints & reviews'],
                ['Operations', 'Owner dashboard', 'Manager dashboard', 'Rooms & bed allocation', 'Resident management'],
                ['Platform', 'Admin dashboard', 'Listing moderation', 'Account administration', 'Shared notifications'],
              ].map(([group, ...items]) => <div key={group} className="rounded-2xl border border-white/30 bg-white/20 p-4"><h3 className="font-extrabold text-white/90">{group}</h3><ul className="mt-3 space-y-2">{items.map(item => <li key={item} className="rounded-lg border border-violet-200 bg-white/70 px-3 py-2 text-xs text-slate-800">{item}</li>)}</ul></div>)}
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-7xl px-4 pb-20 sm:px-8">
          <div className="rounded-3xl bg-gradient-to-br from-violet-700 to-violet-800 px-6 py-14 text-center text-white">
            <h2 className="text-3xl font-black sm:text-4xl">Your Next Stay Starts Here.</h2>
            <p className="mx-auto mt-3 max-w-md text-white/90">Find a place that feels right and people you feel comfortable living with.</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link href="/onboarding" className={secondary}>Get Started</Link>
              <Link href="/tenant/rooms" className={`${primary} border border-white/30`}>Explore PGs</Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
