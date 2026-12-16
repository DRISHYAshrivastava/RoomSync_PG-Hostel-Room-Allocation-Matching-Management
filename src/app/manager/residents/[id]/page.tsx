'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import ResidentProfile from '@/components/workspace/ResidentProfile';

export default function ResidentProfilePage() {
  const { id } = useParams<{ id: string }>();
  return <ResidentProfile residentId={id} basePath="/manager" />;
}
