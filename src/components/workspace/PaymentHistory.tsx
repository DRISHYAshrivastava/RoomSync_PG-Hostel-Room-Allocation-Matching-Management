'use client';

import React from 'react';
import { Wallet } from 'lucide-react';
import { balanceOf, liveStatus, monthLabel, rentTotals, sortNewestFirst } from '@/lib/rent';
import { formatINR } from '@/lib/utils';
import { fmtDate } from '@/lib/workspace';
import type { PaymentRecord } from '@/types';
import { Stat } from './ui';
import { PaymentList } from './RentPaymentsPanel';

/**
 * Rent and payment history of one resident: totals, the next amount due, and every monthly record with
 * its status and receipt. Used by the tenant (their own) and by owners and managers (a resident they operate).
 */
export default function PaymentHistory({ payments, residentName, canRecord = false, onPay }: { payments: PaymentRecord[]; residentName: string; canRecord?: boolean; onPay?: (p: PaymentRecord) => void }) {
  const t = rentTotals(payments);
  const unpaid = sortNewestFirst(payments).filter((p) => { const st = liveStatus(p); return st !== 'waived' && balanceOf(p) > 0; }).reverse();
  const next = unpaid[0];
  return (
    <div className="space-y-4" id="payment-history">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Total billed" value={formatINR(t.billed)} sub={`${payments.length} monthly record${payments.length === 1 ? '' : 's'}`} />
        <Stat label="Paid so far" value={formatINR(t.collected)} />
        <Stat label="Balance due" value={formatINR(t.pending)} sub={t.overdueCount > 0 ? `${t.overdueCount} overdue` : 'Nothing overdue'} />
        <Stat label="Next due" value={next ? formatINR(balanceOf(next)) : 'All paid'} sub={next ? `${monthLabel(next.period)} · by ${fmtDate(next.dueDate)}` : undefined} />
      </div>
      <PaymentList payments={payments} nameOf={() => residentName} showResident={false} onPay={onPay} canRecord={canRecord} />
      <p className="flex items-center gap-1.5 text-[11px] text-slate-600"><Wallet className="h-3.5 w-3.5" />Demo records: no real money moves. Receipts can be downloaded for payments that have been recorded.</p>
    </div>
  );
}
