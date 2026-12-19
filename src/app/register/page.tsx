import RegisterClient from './RegisterClient';

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ role?: string }> }) {
  const { role } = await searchParams;
  const initial = role === 'owner' || role === 'manager' || role === 'tenant' ? role : 'tenant';
  return <RegisterClient initialRole={initial} />;
}
