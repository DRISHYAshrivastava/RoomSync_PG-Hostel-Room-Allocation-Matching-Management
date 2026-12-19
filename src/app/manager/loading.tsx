import CatLoader from '@/components/common/CatLoader';

// Shown by Next.js the moment a page is opened, while its content is still loading.
export default function Loading() {
  return <CatLoader label="Loading…" />;
}
