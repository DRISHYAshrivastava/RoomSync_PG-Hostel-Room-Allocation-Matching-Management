'use client';
import { useApp } from '@/context/AppContext';

export function useManagerProperty() {
  const { currentAccount, properties, activePropertyId, setActivePropertyId } = useApp();
  const assignedIds = currentAccount?.propertyIds || [];
  const assignedProperties = properties.filter((p) => assignedIds.includes(p.id));
  const selectedId = assignedIds.includes(activePropertyId) ? activePropertyId : assignedIds[0];
  const property = assignedProperties.find((p) => p.id === selectedId) || null;
  return { property, manager: currentAccount, assignedProperties, activePropertyId: selectedId, setActivePropertyId };
}
