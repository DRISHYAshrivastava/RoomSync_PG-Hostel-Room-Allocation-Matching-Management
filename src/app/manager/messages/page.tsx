'use client';

import React, { Suspense } from 'react';
import MessagesView from '@/components/messages/MessagesView';

export default function MessagesPage() {
  return <Suspense fallback={<p className="text-sm text-slate-600">Loading messages…</p>}><MessagesView /></Suspense>;
}
