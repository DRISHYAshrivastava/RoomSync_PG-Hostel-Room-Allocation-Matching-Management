'use client';

import React, { useRef } from 'react';
import { ImagePlus, X, Sparkles } from 'lucide-react';
import { SAMPLE_PHOTOS } from '@/data/demoData';

// shrink uploaded photos so they fit in localStorage
function shrink(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new window.Image();
      img.onload = () => {
        const max = 640;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = img.width * scale;
        c.height = img.height * scale;
        c.getContext('2d')?.drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/jpeg', 0.6));
      };
      img.onerror = reject;
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export default function PhotoPicker({
  photos, onChange, max = 4, dark = false,
}: { photos: string[]; onChange: (p: string[]) => void; max?: number; dark?: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  const box = dark ? 'border-violet-200 bg-white text-slate-700' : 'border-violet-300 bg-white text-slate-600';

  const add = async (files: FileList | null) => {
    if (!files) return;
    const out: string[] = [];
    for (const f of Array.from(files).slice(0, max - photos.length)) {
      try { out.push(await shrink(f)); } catch { /* skip unreadable file */ }
    }
    onChange([...photos, ...out]);
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {photos.map((p, i) => (
          <div key={i} className="relative w-20 h-20 rounded-xl overflow-hidden border border-violet-300">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p} alt={`Upload ${i + 1}`} className="w-full h-full object-cover" />
            <button type="button" onClick={() => onChange(photos.filter((_, j) => j !== i))}
              className="absolute top-0.5 right-0.5 bg-indigo-950/70 text-white rounded-full p-0.5" aria-label="Remove photo">
              <X className="w-3 h-3" />
            </button>
          </div>
        ))}
        {photos.length < max && (
          <button type="button" onClick={() => ref.current?.click()}
            className={`w-20 h-20 rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-1 text-[10px] font-bold ${box}`}>
            <ImagePlus className="w-5 h-5" /> Upload
          </button>
        )}
      </div>
      <input ref={ref} type="file" accept="image/*" multiple hidden onChange={(e) => { add(e.target.files); e.target.value = ''; }} />
      {photos.length < max && (
        <button type="button" onClick={() => onChange([...photos, SAMPLE_PHOTOS[photos.length % SAMPLE_PHOTOS.length]])}
          className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:text-indigo-700">
          <Sparkles className="w-3 h-3" /> Add a sample photo (for demo)
        </button>
      )}
    </div>
  );
}
