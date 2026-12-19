import type { PaymentRecord } from '@/types';
import { monthLabel } from '@/lib/rent';

/** Builds a one-page demo receipt PDF in the browser. It is generated from the payment record, so it needs no stored file. */
export function receiptPdf(p: PaymentRecord, residentName: string): Blob {
  const esc = (t: string) => t.replace(/[\\()]/g, '\\$&').replace(/[^\x20-\x7e]/g, '?');
  const lines = [
    'RoomSync demo receipt', `Receipt no: ${p.receiptId ?? '-'}`, `Resident: ${residentName}`, `Rent for: ${monthLabel(p.period)}`,
    `Amount paid: INR ${p.paidAmount}`, `Paid on: ${p.paidDate ?? '-'}`, p.note ? `Note: ${p.note}` : 'Note: -',
    'DEMO ONLY. No real payment was made and this is not a valid receipt.',
  ];
  const content = ['BT /F1 20 Tf 60 760 Td (' + esc(lines[0]) + ') Tj ET', ...lines.slice(1).map((l, i) => `BT /F1 12 Tf 60 ${720 - i * 26} Td (${esc(l)}) Tj ET`)].join('\n');
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let pdf = '%PDF-1.4\n'; const offsets: number[] = [];
  objs.forEach((o, i) => { offsets.push(pdf.length); pdf += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = pdf.length;
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offsets.map((o) => String(o).padStart(10, '0') + ' 00000 n \n').join('');
  pdf += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new Blob([pdf], { type: 'application/pdf' });
}

/** Returns an error message, or null when the download started. */
export async function downloadReceipt(p: PaymentRecord, residentName: string): Promise<string | null> {
  try {
    const url = URL.createObjectURL(receiptPdf(p, residentName));
    const a = document.createElement('a'); a.href = url; a.download = `Receipt ${p.receiptId ?? p.id}.pdf`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
    return null;
  } catch (e) { return e instanceof Error ? e.message : 'Could not create the receipt.'; }
}
