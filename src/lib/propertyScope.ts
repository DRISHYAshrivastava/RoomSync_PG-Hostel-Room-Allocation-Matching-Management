// Everything a property workspace tab may show for ONE property. The store has already filtered the view to
// what the signed-in account may see; this narrows it again to the selected property so no tab can leak a
// record from a sibling property.
import type { StoreView } from './selectors';

export function scopeToProperty(view: Pick<StoreView, 'rooms' | 'residents' | 'allResidents' | 'payments' | 'stays' | 'documents' | 'complaints' | 'reviews' | 'enquiries' | 'accounts' | 'conversations'>, propertyId: string) {
  const rooms = view.rooms.filter((r) => r.propertyId === propertyId);
  return {
    rooms,
    beds: rooms.flatMap((room) => room.beds.map((bed) => ({ room, bed }))),
    residents: view.residents.filter((r) => r.propertyId === propertyId),
    allResidents: view.allResidents.filter((r) => r.propertyId === propertyId),
    payments: view.payments.filter((p) => p.propertyId === propertyId),
    stays: view.stays.filter((s) => s.propertyId === propertyId),
    documents: view.documents.filter((d) => d.propertyId === propertyId && d.category !== 'attachment' && d.category !== 'evidence'),
    complaints: view.complaints.filter((c) => c.propertyId === propertyId),
    reviews: view.reviews.filter((r) => r.propertyId === propertyId),
    enquiries: view.enquiries.filter((e) => e.propertyId === propertyId),
    managers: view.accounts.filter((a) => a.role === 'manager' && (a.propertyIds ?? []).includes(propertyId)),
    conversations: view.conversations.filter((c) => c.propertyId === propertyId),
  };
}
export type PropertyScope = ReturnType<typeof scopeToProperty>;
