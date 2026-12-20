'use client';

import React, { useState, Suspense } from 'react';
import OwnerSidebar from '@/components/owner/OwnerSidebar';
import OwnerHeader from '@/components/owner/OwnerHeader';
import MobileDrawer from '@/components/nav/MobileDrawer';
import RoleGuard from '@/components/common/RoleGuard';
import ListingNotices from '@/components/common/ListingNotices';

export default function OwnerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <RoleGuard allow="owner">
    <div className="min-h-screen text-slate-900 flex flex-col">
      <div className="flex-1 flex overflow-hidden">
        {/* Desktop Sidebar */}
        <aside aria-label="Owner navigation sidebar" className="hidden md:block flex-shrink-0 sticky top-0 h-screen">
          <Suspense fallback={<div className="w-64 bg-violet-700 h-full" />}>
            <OwnerSidebar />
          </Suspense>
        </aside>

        {/* Mobile Drawer */}
        <MobileDrawer open={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} label="Owner menu">
          <Suspense fallback={null}>
            <OwnerSidebar onCloseMobile={() => setMobileMenuOpen(false)} />
          </Suspense>
        </MobileDrawer>

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
          <OwnerHeader onOpenMobileMenu={() => setMobileMenuOpen(true)} />
          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
            <ListingNotices />
            {children}
          </main>
        </div>
      </div>
    </div>
    </RoleGuard>
  );
}
