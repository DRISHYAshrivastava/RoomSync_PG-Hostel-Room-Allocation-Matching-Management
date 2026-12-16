'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import { useTrust } from '@/lib/trust';

// New tenants fill living preferences before they can explore listings.
export default function PrefsGate({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { currentAccount } = useApp();
  const { prefs } = useTrust();
  const exploring = /^\/tenant\/(dashboard|rooms|matches|compare|roommates)/.test(path);
  if (!exploring || !currentAccount || currentAccount.id === 'tenant-demo' || prefs.includes(currentAccount.id)) return <>{exploring && <p className="mb-3 text-xs text-slate-600">Showing PGs that fit your budget, gender and sharing choice. <Link href="/tenant/preferences" className="font-bold text-violet-700 underline">Change preferences</Link></p>}{children}</>;
  return (
    <div className="mx-auto max-w-md space-y-3 rounded-2xl border border-violet-200 bg-white p-6 text-center">
      <h1 className="text-lg font-black">Tell us how you live</h1>
      <p className="text-sm text-slate-600">Fill in your living preferences to see PGs that suit you.</p>
      <Link href="/tenant/preferences" className="inline-block rounded-xl bg-violet-600 px-4 py-2 text-sm font-bold text-white">Fill preferences</Link>
    </div>
  );
}
