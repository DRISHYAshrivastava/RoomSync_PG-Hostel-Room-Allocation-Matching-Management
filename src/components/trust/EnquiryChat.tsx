'use client';
import { useState } from 'react';
import AdminChat from '@/components/trust/AdminChat';
import CallButton from '@/components/common/CallButton';
import { useApp } from '@/context/AppContext';
import { presence, useTrust } from '@/lib/trust';

export default function EnquiryChat({ id, propertyId, tenantId, asOwner = false }: { id: string; propertyId: string; tenantId: string; asOwner?: boolean }) {
  const { properties, accounts } = useApp();
  const { chat, seen } = useTrust();
  const [open, setOpen] = useState(false);
  const p = properties.find((x) => x.id === propertyId);
  const otherId = asOwner ? tenantId : p?.ownerId ?? '';
  const phone = asOwner ? accounts.find((a) => a.id === tenantId)?.phone : p?.ownerPhone;
  const name = asOwner ? 'tenant' : 'owner';
  const thread = `enq:${id}`;
  const unread = chat.filter((m) => m.userId === thread && m.fromAdmin !== asOwner && !m.read).length;
  return (
    <div className="my-2 space-y-2 rounded-2xl border border-violet-200 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="text-xs font-bold text-violet-700">
          {open ? 'Hide chat' : `Chat with ${name}`}{unread > 0 && ` (${unread} new)`}
        </button>
        <span className="text-[11px] text-slate-500">{presence(seen[otherId])}</span>
        {phone && <CallButton label={`Call ${name}`} phone={phone} name={name} />}
      </div>
      {open && <AdminChat userId={thread} asAdmin={asOwner} />}
    </div>
  );
}
