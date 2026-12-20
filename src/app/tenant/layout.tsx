'use client';

import React, { useState, Suspense } from 'react';
import TenantSidebar from '@/components/tenant/TenantSidebar';
import TenantHeader from '@/components/tenant/TenantHeader';
import MobileDrawer from '@/components/nav/MobileDrawer';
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
        <MobileDrawer open={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} label="Tenant menu">
          <Suspense fallback={null}>
            <TenantSidebar onCloseMobile={() => setMobileMenuOpen(false)} />
          </Suspense>
        </MobileDrawer>

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
          <TenantHeader onOpenMobileMenu={() => setMobileMenuOpen(true)} />
          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
            {children}
          </main>
        </div>
      </div>
    <CompareTray />
    </div>
    </RoleGuard>
  );
}
