'use client';

import React, { useMemo, useState } from 'react';
import { Download, FlaskConical, Plus } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { balanceOf, liveStatus, monthLabel, rentTotals, sortNewestFirst } from '@/lib/rent';
import { formatINR } from '@/lib/utils';
import { fmtDate } from '@/lib/workspace';
import type { PaymentRecord, Resident } from '@/types';
import { Empty, Field, Modal, PayBadge, Stat, btnGhost, btnPrimary, inputCls } from './ui';
import { downloadReceipt } from './receipt';

export function DemoNotice() {
  return <p className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs font-semibold text-amber-900"><FlaskConical className="mt-0.5 h-4 w-4 shrink-0" />Demo payments. Recording a payment here only updates this prototype. No money is collected and no payment gateway is used.</p>;
}

/** Record payment dialog, shared by the property tab and the resident profile. */
export function RecordPaymentModal({ payment, name, onClose }: { payment: PaymentRecord; name: string; onClose: () => void }) {
  const { recordPayment } = useApp();
  const balance = balanceOf(payment);
  const [amount, setAmount] = useState(String(balance));
  const [note, setNote] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [err, setErr] = useState('');
  return (
    <Modal title={`Record demo payment · ${name}`} onClose={onClose}>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); const r = recordPayment(payment.id, { amount: Number(amount), note: note.trim() || undefined, paidDate: date }); if (r.ok) onClose(); else setErr(r.error); }}>
        <DemoNotice />
        <p className="text-xs text-slate-700">{monthLabel(payment.period)} · due {fmtDate(payment.dueDate)} · balance <b>{formatINR(balance)}</b></p>
        <Field label="Amount (₹)"><input className={inputCls} type="number" min={1} max={balance} value={amount} onChange={(e) => { setAmount(e.target.value); setErr(''); }} required /></Field>
        <Field label="Payment date"><input className={inputCls} type="date" value={date} onChange={(e) => setDate(e.target.value)} required /></Field>
        <Field label="Note"><input className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Cash, UPI reference…" /></Field>
        {err && <p role="alert" className="rounded-xl bg-rose-50 p-2 text-xs font-bold text-rose-700">{err}</p>}
        <div className="flex justify-end gap-2"><button type="button" className={btnGhost} onClick={onClose}>Cancel</button><button className={btnPrimary}>Record demo payment</button></div>
      </form>
    </Modal>
  );
}

function AddDueModal({ residents, onClose }: { residents: Resident[]; onClose: () => void }) {
  const { addPaymentDue } = useApp();
  const [residentId, setResidentId] = useState(residents[0]?.id ?? '');
  const [period, setPeriod] = useState(new Date().toISOString().slice(0, 7));
  const [dueDate, setDueDate] = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');
  return (
    <Modal title="Add a rent due" onClose={onClose}>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); const r = addPaymentDue({ residentId, period, dueDate: dueDate || undefined, amount: amount ? Number(amount) : undefined, note: note.trim() || undefined }); if (r.ok) onClose(); else setErr(r.error); }}>
        <Field label="Resident"><select className={inputCls} value={residentId} onChange={(e) => setResidentId(e.target.value)}>{residents.map((r) => <option key={r.id} value={r.id}>{r.name} · {r.roomNo}/{r.bed}</option>)}</select></Field>
        <Field label="Month"><input className={inputCls} type="month" value={period} onChange={(e) => { setPeriod(e.target.value); setErr(''); }} required /></Field>
        <Field label="Due date" hint="Leave empty to use the 5th of that month."><input className={inputCls} type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></Field>
        <Field label="Amount (₹)" hint="Leave empty to use the resident's rent."><input className={inputCls} type="number" min={1} value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
        <Field label="Note"><input className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
        {err && <p role="alert" className="rounded-xl bg-rose-50 p-2 text-xs font-bold text-rose-700">{err}</p>}
        <div className="flex justify-end gap-2"><button type="button" className={btnGhost} onClick={onClose}>Cancel</button><button className={btnPrimary}>Add due</button></div>
      </form>
    </Modal>
  );
}

/** Payment history table on wide screens, cards on phones. */
export function PaymentList({ payments, nameOf, showResident = !!nameOf, onPay, canRecord }: { payments: PaymentRecord[]; nameOf?: (p: PaymentRecord) => string; /** Show a Resident column / name. Off for a single resident's own history. */ showResident?: boolean; onPay?: (p: PaymentRecord) => void; canRecord: boolean }) {
  const { documents, addToast } = useApp();
  void documents;
  const rows = sortNewestFirst(payments);
  if (rows.length === 0) return <Empty>No rent records yet.</Empty>;
  const actions = (p: PaymentRecord) => (
    <span className="flex flex-wrap gap-1.5">
      {canRecord && balanceOf(p) > 0 && <button className={btnGhost} onClick={() => onPay?.(p)}>Record payment</button>}
      {p.receiptId && <button className={btnGhost} onClick={async () => { const e = await downloadReceipt(p, nameOf?.(p) ?? 'Resident'); if (e) addToast('Could not download', e, 'error'); }}><Download className="h-3.5 w-3.5" />Receipt</button>}
    </span>
  );
  return (
    <>
      <div className="hidden overflow-x-auto rounded-2xl border border-violet-200 bg-white md:block">
        <table className="w-full text-left text-xs">
          <thead className="bg-violet-50 text-[10px] uppercase text-slate-600"><tr>{[showResident ? 'Resident' : null, 'Month', 'Due date', 'Amount', 'Paid', 'Balance', 'Status', 'Paid on', 'Note', ''].filter((h) => h !== null).map((h, i) => <th key={i} className="px-3 py-3">{h}</th>)}</tr></thead>
          <tbody>{rows.map((p) => (
            <tr key={p.id} className="border-t border-violet-100 text-slate-800">
              {showResident && nameOf && <td className="px-3 py-2.5 font-bold">{nameOf(p)}</td>}
              <td className="px-3">{monthLabel(p.period)}</td><td className="px-3">{fmtDate(p.dueDate)}</td><td className="px-3">{formatINR(p.amount)}</td><td className="px-3">{formatINR(p.paidAmount)}</td>
              <td className="px-3 font-bold">{formatINR(balanceOf(p))}</td><td className="px-3"><PayBadge s={liveStatus(p)} /></td><td className="px-3">{fmtDate(p.paidDate)}</td><td className="max-w-[10rem] truncate px-3" title={p.note}>{p.note ?? '—'}</td><td className="px-3 py-2">{actions(p)}</td>
            </tr>))}</tbody>
        </table>
      </div>
      <ul className="space-y-2 md:hidden">{rows.map((p) => (
        <li key={p.id} className="space-y-1.5 rounded-2xl border border-violet-200 bg-white p-3 text-xs text-slate-800">
          <div className="flex items-center justify-between gap-2"><b className="text-sm">{showResident && nameOf ? `${nameOf(p)} · ` : ''}{monthLabel(p.period)}</b><PayBadge s={liveStatus(p)} /></div>
          <p>Due {fmtDate(p.dueDate)} · Amount {formatINR(p.amount)} · Paid {formatINR(p.paidAmount)} · <b>Balance {formatINR(balanceOf(p))}</b></p>
          {p.paidDate && <p>Paid on {fmtDate(p.paidDate)}</p>}{p.note && <p className="text-slate-600">Note: {p.note}</p>}
          {actions(p)}
        </li>))}</ul>
    </>
  );
}

export default function RentPaymentsPanel({ propertyId, canRecord = true }: { propertyId: string; canRecord?: boolean }) {
  const { payments, allResidents } = useApp();
  const mine = useMemo(() => payments.filter((p) => p.propertyId === propertyId), [payments, propertyId]);
  const people = allResidents.filter((r) => r.propertyId === propertyId);
  const live = people.filter((r) => (r.status ?? 'active') !== 'checked-out');
  const t = rentTotals(mine);
  const [paying, setPaying] = useState<PaymentRecord | null>(null);
  const [adding, setAdding] = useState(false);
  const [view, setView] = useState<'all' | 'pending' | 'paid'>('all');
  const shown = mine.filter((p) => (view === 'all' ? true : view === 'paid' ? liveStatus(p) === 'paid' : !['paid', 'waived'].includes(liveStatus(p))));
  return (
    <section className="space-y-4">
      <DemoNotice />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Billed" value={formatINR(t.billed)} /><Stat label="Collected" value={formatINR(t.collected)} />
        <Stat label="Pending" value={formatINR(t.pending)} /><Stat label="Overdue" value={formatINR(t.overdue)} sub={`${t.overdueCount} record${t.overdueCount === 1 ? '' : 's'}`} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1 rounded-xl border border-violet-200 bg-white p-1" role="group" aria-label="Filter payments">
          {(['all', 'pending', 'paid'] as const).map((v) => <button key={v} onClick={() => setView(v)} aria-pressed={view === v} className={`rounded-lg px-3 py-1.5 text-xs font-bold capitalize ${view === v ? 'bg-violet-600 text-white' : 'text-slate-700'}`}>{v === 'pending' ? 'Pending & overdue' : v}</button>)}
        </div>
        {canRecord && <button className={btnPrimary} onClick={() => setAdding(true)} disabled={live.length === 0}><Plus className="h-3.5 w-3.5" />Add rent due</button>}
      </div>
      <PaymentList payments={shown} nameOf={(p) => people.find((r) => r.id === p.residentId)?.name ?? 'Former resident'} onPay={setPaying} canRecord={canRecord} />
      {paying && <RecordPaymentModal payment={paying} name={people.find((r) => r.id === paying.residentId)?.name ?? 'Resident'} onClose={() => setPaying(null)} />}
      {adding && <AddDueModal residents={live} onClose={() => setAdding(false)} />}
    </section>
  );
}
