'use client';
export default function SortSelect({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: string[] }) {
  return (
    <label className="flex items-center justify-end gap-2 text-xs font-bold text-slate-700">Sort by
      <select value={value} onChange={(e) => onChange(e.target.value)} className="rounded-lg border border-violet-200 bg-white px-2 py-1.5">
        {options.map((o) => <option key={o}>{o}</option>)}
      </select>
    </label>
  );
}
