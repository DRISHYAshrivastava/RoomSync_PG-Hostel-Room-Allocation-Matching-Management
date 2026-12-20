'use client';

import React, { useState, Suspense } from 'react';
import AdminSidebar from '@/components/admin/AdminSidebar';
import AdminHeader from '@/components/admin/AdminHeader';
import MobileDrawer from '@/components/nav/MobileDrawer';
import RoleGuard from '@/components/common/RoleGuard';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <RoleGuard allow="admin">
    <div className="min-h-screen text-slate-900 flex flex-col">
      <div className="flex-1 flex overflow-hidden">
        {/* Desktop Sidebar */}
        <aside aria-label="Admin navigation sidebar" className="hidden md:block flex-shrink-0 sticky top-0 h-screen">
          <Suspense fallback={<div className="w-64 bg-violet-700 h-full" />}>
            <AdminSidebar />
          </Suspense>
        </aside>

        {/* Mobile Drawer */}
        <MobileDrawer open={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} label="Admin menu">
          <Suspense fallback={null}>
            <AdminSidebar onCloseMobile={() => setMobileMenuOpen(false)} />
          </Suspense>
        </MobileDrawer>

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
          <AdminHeader onOpenMobileMenu={() => setMobileMenuOpen(true)} />
          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
            {children}
          </main>
        </div>
      </div>
    </div>
    </RoleGuard>
  );
}
