'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { Sparkles, UserCheck, Menu, X, ArrowRight } from 'lucide-react';
import ThemeToggle from '@/components/common/ThemeToggle';

function NavbarContent() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = usePathname();

  const navLinks = [
    { label: 'Home', href: '/' },
    { label: 'Explore PGs', href: '/tenant/rooms' },
    { label: 'How It Works', href: '/#how-it-works' },
  ];

  return (
    <header className="bg-white/95 backdrop-blur-md border-b border-violet-200 sticky top-0 z-40 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-11 h-11 rounded-xl overflow-hidden bg-white shadow-md shadow-indigo-600/10 group-hover:scale-105 transition-transform">
            <Image src="/roomsync-logo.webp" alt="RoomSync" width={88} height={88} className="w-full h-full object-contain" priority />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-xl text-slate-900 tracking-tight">
                Room<span className="text-indigo-600">Sync</span>
              </span>
              <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-sky-100 text-sky-800">
                Roommate Match
              </span>
            </div>
            <p className="text-[10px] text-slate-600 hidden sm:block font-medium">
              Smart PG & Roommate Matching
            </p>
          </div>
        </Link>

        {/* Desktop Navigation Links */}
        <nav className="hidden md:flex items-center gap-7">
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.label}
                href={link.href}
                className={`text-sm font-medium transition-colors ${
                  isActive
                    ? 'text-indigo-600 font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Action CTAs */}
        <div className="hidden sm:flex items-center gap-3">
          <ThemeToggle />
          <Link
            href="/login"
            className="text-sm font-medium text-slate-700 hover:text-indigo-600 px-3 py-2 rounded-lg hover:bg-violet-50 transition-colors flex items-center gap-1.5"
          >
            <UserCheck className="w-4 h-4 text-slate-600" />
            <span>Login</span>
          </Link>
          <Link
            href="/onboarding"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-sky-600 to-violet-600 hover:from-sky-700 to-violet-700 rounded-xl shadow-sm shadow-indigo-500/25 transition-all hover:shadow hover:shadow-indigo-500/30 active:scale-95"
          >
            <Sparkles className="w-4 h-4 text-white/90" />
            <span>Get Started</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Mobile menu button */}
        <div className="md:hidden flex items-center gap-2">
          <Link
            href="/login"
            className="text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-violet-100 text-slate-700"
          >
            Login
          </Link>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-violet-100 transition-colors"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-violet-200 bg-white px-4 pt-3 pb-5 space-y-2.5 animate-in slide-in-from-top-2">
          {navLinks.map((link) => (
            <Link
              key={link.label}
              href={link.href}
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-600"
            >
              {link.label}
            </Link>
          ))}
          <div className="pt-3 border-t border-violet-100 flex flex-col gap-2">
            <Link
              href="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full text-center py-2 text-sm font-semibold rounded-lg border border-violet-200 text-slate-700 hover:bg-violet-50"
            >
              Login
            </Link>
            <Link
              href="/onboarding"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full text-center py-2 text-sm font-semibold rounded-lg bg-gradient-to-r from-sky-600 to-violet-600 text-white shadow-sm"
            >
              Get Started
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

export default function Navbar() {
  return (
    <Suspense fallback={<div className="h-16 bg-white border-b border-violet-200" />}>
      <NavbarContent />
    </Suspense>
  );
}
