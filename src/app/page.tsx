'use client';

import React, { useEffect, useRef } from 'react';
import Link from 'next/link';
import Navbar from '@/components/common/Navbar';
import Footer from '@/components/common/Footer';
import RoommateMatching from '@/components/landing/RoommateMatching';
import JourneyTabs from '@/components/landing/JourneyTabs';
import PlatformFlow from '@/components/landing/PlatformFlow';
import HeroVideo from '@/components/landing/HeroVideo';
import { useApp } from '@/context/AppContext';
import { formatINR } from '@/lib/utils';
import { ArrowRight, CalendarCheck, Check, FileText, Heart, Search, Sparkles, Wrench, BedDouble, Users, Star, Scale } from 'lucide-react';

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
      <Item i={0}><Person name="Aarav" note="Night owl, vegetarian" /></Item>
      <Item i={2} className="flex items-center gap-2 text-xs font-bold text-violet-600">
        <span className="rs-line h-0.5 flex-1 bg-violet-500" />89% compatible<span className="rs-line h-0.5 flex-1 bg-violet-500" />
      </Item>
      <Item i={1}><Person name="Kabir" note="Night owl, vegetarian" /></Item>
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

export default function LandingPage() {
  const { properties } = useApp();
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
  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-transparent text-slate-900">
      <Navbar />
      <main className="flex-1 space-y-20 sm:space-y-28">
        {/* HERO */}
        <section className="relative mx-auto grid w-full max-w-7xl items-center gap-12 px-4 pt-12 sm:px-8 lg:grid-cols-2 lg:pt-20">
          <div aria-hidden="true" className="pointer-events-none absolute -left-24 -top-10 h-72 w-72 rounded-full bg-violet-400/30 blur-3xl animate-float-soft" />
          <div aria-hidden="true" className="pointer-events-none absolute right-0 top-24 h-64 w-64 rounded-full bg-sky-400/30 blur-3xl animate-float-soft" style={{ animationDelay: '-2s' }} />
          <div className="relative space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-violet-300 bg-white/80 px-3 py-1 text-xs font-bold text-violet-700"><Sparkles className="h-3.5 w-3.5" /> Smart roommate matching</span>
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
          <HeroVideo />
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

        <RoommateMatching />

        {/* HOW IT WORKS */}
        <section id="how-it-works" className="mx-auto w-full max-w-7xl scroll-mt-20 px-4 sm:px-8">
          <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-950 via-violet-900 to-indigo-900 px-5 py-12 text-white shadow-2xl shadow-violet-400/30 sm:px-10 sm:py-16">
            <div className="mx-auto max-w-6xl space-y-10">
              <div className="space-y-4 text-center">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-sky-300">How it works</p>
                <h2 className="text-3xl font-black sm:text-5xl">Four journeys, one platform</h2>
                <p className="mx-auto max-w-xl text-violet-100">Pick a journey and step through it. Tenants and residents are the same person at different stages.</p>
              </div>
              <JourneyTabs />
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
        <PlatformFlow propertyId={properties[0]?.id} />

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
