'use client';
import { useApp } from '@/context/AppContext';

export function useManagerProperty() {
  const { currentAccount, properties } = useApp();
  const id = currentAccount?.propertyIds?.[0];
  return { property: properties.find((p) => p.id === id) || null, manager: currentAccount };
}
