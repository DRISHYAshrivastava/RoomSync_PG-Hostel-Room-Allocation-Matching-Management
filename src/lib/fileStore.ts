// File bytes live in IndexedDB (never localStorage). The shared store only keeps DocumentRecord metadata,
// whose `fileRef` points at a key in this database. Prototype note: IndexedDB is per-browser and per-device,
// so a file uploaded in one browser is not available in another. A real backend would use object storage.
import type { DocumentRecord } from '@/types';
import { newId } from '@/lib/ids';

const DB_NAME = 'roomsync_files';
const STORE = 'files';
export const ALLOWED_TYPES = ['application/pdf', 'image/jpeg', 'image/png'] as const;
export const MAX_FILE_BYTES = 5 * 1024 * 1024;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('This browser does not support file storage.'));
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE); };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Could not open file storage.'));
  });
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  try {
    return await new Promise<T>((resolve, reject) => {
      const t = db.transaction(STORE, mode);
      const r = fn(t.objectStore(STORE));
      t.oncomplete = () => resolve(r.result);
      t.onerror = () => reject(t.error ?? new Error('File storage failed.'));
      t.onabort = () => reject(t.error ?? new Error('File storage was interrupted.'));
    });
  } finally { db.close(); }
}

export const newFileRef = () => newId('file');
export const putFile = (key: string, blob: Blob) => tx('readwrite', (s) => s.put(blob, key)).then(() => undefined);
export const getFile = (key: string) => tx<Blob | undefined>('readonly', (s) => s.get(key) as IDBRequest<Blob | undefined>);
/** Only used to roll back an upload whose metadata record was refused. Documents themselves are never deleted. */
export const deleteFile = (key: string) => tx('readwrite', (s) => s.delete(key)).then(() => undefined);

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

/** Some browsers report an empty type; fall back to the extension. */
export function detectMime(file: { name: string; type: string }): string {
  if (file.type) return file.type;
  const ext = file.name.toLowerCase().split('.').pop();
  return ext === 'pdf' ? 'application/pdf' : ext === 'png' ? 'image/png' : ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : '';
}

/** Returns a clear error message, or null when the file is acceptable. */
export function validateFile(file: { name: string; type: string; size: number } | null | undefined): string | null {
  if (!file) return 'Choose a file to upload.';
  if (file.size <= 0) return 'That file is empty.';
  if (!(ALLOWED_TYPES as readonly string[]).includes(detectMime(file))) return 'Only PDF, JPG and PNG files are allowed.';
  if (file.size > MAX_FILE_BYTES) return `That file is ${formatBytes(file.size)}. The limit is ${formatBytes(MAX_FILE_BYTES)}.`;
  return null;
}

/** "1234" -> "XXXX XXXX 1234". Only the last four digits are ever kept. */
export function maskFromLast4(digits: string): string | undefined {
  const d = digits.replace(/\D/g, '');
  return d.length === 4 ? `XXXX XXXX ${d}` : undefined;
}

/* ---------- fictional demo files so seeded records are not empty ---------- */
function demoPdf(lines: string[]): Blob {
  const esc = (t: string) => t.replace(/[\\()]/g, '\\$&');
  const content = ['BT /F1 20 Tf 60 740 Td (' + esc(lines[0]) + ') Tj ET', ...lines.slice(1).map((l, i) => `BT /F1 12 Tf 60 ${700 - i * 24} Td (${esc(l)}) Tj ET`)].join('\n');
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [];
  objs.forEach((o, i) => { offsets.push(pdf.length); pdf += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = pdf.length;
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offsets.map((o) => String(o).padStart(10, '0') + ' 00000 n \n').join('');
  pdf += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new Blob([pdf], { type: 'application/pdf' });
}

function demoPng(lines: string[]): Promise<Blob | null> {
  if (typeof document === 'undefined') return Promise.resolve(null);
  const c = document.createElement('canvas'); c.width = 640; c.height = 400;
  const g = c.getContext('2d'); if (!g) return Promise.resolve(null);
  g.fillStyle = '#f5f3ff'; g.fillRect(0, 0, 640, 400);
  g.strokeStyle = '#7c3aed'; g.lineWidth = 4; g.setLineDash([10, 8]); g.strokeRect(14, 14, 612, 372);
  g.fillStyle = '#6d28d9'; g.fillRect(40, 36, 120, 36); g.fillStyle = '#fff'; g.font = 'bold 16px Arial'; g.fillText('DEMO FILE', 52, 60);
  g.fillStyle = '#1e1b4b'; lines.forEach((l, i) => { g.font = i === 0 ? 'bold 24px Arial' : '18px Arial'; g.fillText(l, 40, 120 + i * 40); });
  return new Promise((res) => c.toBlob((b) => res(b), 'image/png'));
}

/** Loads a document's bytes. Seeded demo records get a generated fictional file the first time they are opened. */
export async function loadDocumentBlob(doc: DocumentRecord): Promise<Blob | undefined> {
  const key = doc.fileRef ?? doc.id;
  const found = await getFile(key);
  if (found) return found;
  if (!doc.demo) return undefined;
  const lines = [doc.title, `File: ${doc.fileName}`, doc.maskedId ? `ID number: ${doc.maskedId}` : 'Fictional sample for the RoomSync demo', 'No real person or real ID is shown here.'];
  const blob = doc.mimeType === 'image/png' ? (await demoPng(lines)) ?? demoPdf(lines) : demoPdf(lines);
  await putFile(key, blob);
  return blob;
}
