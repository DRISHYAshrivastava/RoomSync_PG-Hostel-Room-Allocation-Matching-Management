'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import EnquiryDetail from '@/components/enquiry/EnquiryDetail';

export default function OwnerEnquiryPage() {
  const { id } = useParams<{ id: string }>();
  return <EnquiryDetail enquiryId={id} mode="staff" backHref="/owner/requests" />;
}
