'use client';

import React from 'react';
import { useManagerProperty } from '@/components/ops/useManagerProperty';
import StaffEnquiryList from '@/components/enquiry/StaffEnquiryList';

export default function ManagerEnquiries() {
  const { property } = useManagerProperty();
  if (!property) return null;
  return <StaffEnquiryList propertyId={property.id} base="/manager" />;
}
