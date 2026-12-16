'use client';
import PrefsGate from '@/components/trust/PrefsGate';

import React, { useState, Suspense } from 'react';
import TenantSidebar from '@/components/tenant/TenantSidebar';
import TenantHeader from '@/components/tenant/TenantHeader';
import { X } from 'lucide-react';
import CompareTray from '@/components/tenant/CompareTray';
import RoleGuard from '@/components/common/RoleGuard';

export default function TenantLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <RoleGuard allow="tenant">
    <div className="min-h-screen text-slate-900 flex flex-col">
      <div className="flex-1 flex overflow-hidden">
        {/* Desktop Sidebar */}
        <aside aria-label="Tenant navigation sidebar" className="hidden md:block flex-shrink-0 sticky top-0 h-screen">
          <Suspense fallback={<div className="w-64 bg-violet-700 h-full" />}>
            <TenantSidebar />
          </Suspense>
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex md:hidden">
            <div
              className="fixed inset-0 bg-indigo-950/50 backdrop-blur-sm"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="relative flex-1 flex flex-col max-w-xs w-full bg-gradient-to-b from-sky-700 via-indigo-600 to-violet-700 z-10 shadow-2xl">
              <div className="absolute top-3 right-3">
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 rounded-full text-violet-700 bg-white"
                  aria-label="Close menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <Suspense fallback={null}>
                <TenantSidebar onCloseMobile={() => setMobileMenuOpen(false)} />
              </Suspense>
            </div>
          </div>
        )}

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
          <TenantHeader onOpenMobileMenu={() => setMobileMenuOpen(true)} />
          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
            <PrefsGate>{children}</PrefsGate>
          </main>
        </div>
      </div>
    <CompareTray />
    </div>
    </RoleGuard>
  );
}
