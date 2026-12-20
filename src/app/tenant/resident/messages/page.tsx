'use client';

import React, { Suspense } from 'react';
import ResidentNav from '@/components/ops/ResidentNav';
import MessagesView from '@/components/messages/MessagesView';

export default function ResidentMessagesPage() {
  return (
    <div className="space-y-5 pb-16">
      <ResidentNav />
      <Suspense fallback={<p className="text-sm text-slate-600">Loading messages…</p>}><MessagesView /></Suspense>
    </div>
  );
}
