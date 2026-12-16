'use client';
import AdminChat from '@/components/trust/AdminChat';
import { useApp } from '@/context/AppContext';

import React from 'react';
import ProfileSettings from '@/components/common/ProfileSettings';

export default function ManagerProfilePage() {
  const { currentAccount } = useApp();
  return (
    <div className="max-w-2xl space-y-4 pb-16 text-slate-900">
      <div><h1 className="text-2xl font-black text-slate-900">My profile</h1>
        <p className="text-sm text-slate-600">Add or change your photo. People you message and work with will see it.</p></div>
      <ProfileSettings />
      {currentAccount && <section className="space-y-2"><h2 className="font-extrabold">Chat with admin</h2><AdminChat userId={currentAccount.id} /></section>}
    </div>
  );
}
