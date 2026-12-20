'use client';
import { useTrust } from '@/lib/trust';

import PhotoPicker from '@/components/common/PhotoPicker';
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import { GenderType, MealSlot, SharingType } from '@/types';
import {
  Building2,
  Plus,
  ArrowLeft,
  Check,
  MapPin,
  Sparkles,
} from 'lucide-react';
import Link from 'next/link';

export default function AddPropertyPage() {
  const { proofs } = useTrust();
  const router = useRouter();
  const { addProperty, currentAccount, setActivePropertyId } = useApp();

  const [name, setName] = useState('');
  const [tagline, setTagline] = useState('');
  const [address, setAddress] = useState('');
  const [locality, setLocality] = useState('Sector 15');
  const [city, setCity] = useState('Chandigarh');
  const [genderType, setGenderType] = useState<GenderType>('boys');
  const [monthlyRent, setMonthlyRent] = useState(8500);
  const [securityDeposit, setSecurityDeposit] = useState(8500);
  const [selectedRoomTypes, setSelectedRoomTypes] = useState<SharingType[]>(['double', 'single']);
  const [totalBeds, setTotalBeds] = useState(16);
  const [availableBeds, setAvailableBeds] = useState(4);
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([
    'Wi-Fi',
    'Air conditioning',
    'Attached bathroom',
    'Power backup',
    'Housekeeping',
  ]);
  const [foodOptions, setFoodOptions] = useState<'vegetarian' | 'non-vegetarian' | 'both-allowed' | 'self-cooking'>('vegetarian');
  const [mealsIncluded, setMealsIncluded] = useState(true);
  const [messMeals, setMessMeals] = useState<MealSlot[]>(['breakfast', 'lunch', 'dinner']);
  const [messCharge, setMessCharge] = useState('');
  const [foodError, setFoodError] = useState('');
  const [description, setDescription] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('+91 98140 11223');
  const [quietHours, setQuietHours] = useState('10:00 PM - 7:00 AM');
  const [photos, setPhotos] = useState<string[]>([]);

  const amenityList = [
    'Wi-Fi',
    'Air conditioning',
    'Attached bathroom',
    'Laundry',
    'Washing machine',
    'Power backup',
    'CCTV',
    'Housekeeping',
    'Study area',
    'Parking',
    'Gym',
    'RO Water',
  ];

  const toggleRoomType = (type: SharingType) => {
    setSelectedRoomTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    );
  };

  const toggleAmenity = (amenity: string) => {
    setSelectedAmenities((prev) =>
      prev.includes(amenity) ? prev.filter((a) => a !== amenity) : [...prev, amenity]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mealsIncluded && messMeals.length === 0) { setFoodError('Choose at least one meal the mess serves.'); return; }
    setFoodError('');

    const created = addProperty({
      name,
      tagline: tagline || 'Modern verified PG accommodation',
      address,
      locality,
      city,
      genderType,
      monthlyRent: Number(monthlyRent),
      securityDeposit: Number(securityDeposit),
      roomTypes: selectedRoomTypes.length > 0 ? selectedRoomTypes : ['double'],
      totalBeds: Number(totalBeds),
      availableBeds: Number(availableBeds),
      amenities: selectedAmenities,
      foodOptions,
      mealsIncluded,
      mess: mealsIncluded ? { meals: messMeals, monthlyCharge: messCharge ? Number(messCharge) : undefined } : undefined,
      houseRules: [
        `Quiet hours: ${quietHours}`,
        'Gate closed at 10:30 PM',
        'Visitor register mandatory at reception',
      ],
      distanceLandmarks: [
        { landmark: 'Panjab University (PU)', distanceKm: 1.5 },
        { landmark: 'PEC Sector 12', distanceKm: 2.2 },
      ],
      images: [
        ...(photos.length ? photos : ['https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=1000&q=80', 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1000&q=80']),
      ],
      ownerId: currentAccount?.id || 'owner-rajesh',
      ownerName: currentAccount?.name || 'Demo Owner',
      ownerPhone,
      ownerRating: 4.8,
      verified: true,
      description: description || `${name} offers clean, well-furnished rooms with study desks and high speed internet in ${locality}, ${city}.`,
      availableFrom: '2026-11-01',
      quietHours,
    });

    if (created.ok) { setActivePropertyId(created.value); router.push(mealsIncluded ? '/owner/mess' : '/owner/rooms'); }
  };

  if (!proofs.some((p) => p.ownerId === currentAccount?.id && p.status !== 'rejected')) return (
    <div className="max-w-xl space-y-2 rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm">
      <p className="font-extrabold">Upload ownership proof first</p>
      <p>You can add a property once your proof of ownership is uploaded.</p>
      <Link href="/owner/verification" className="font-bold text-violet-700 underline">Upload proof</Link>
    </div>
  );

  return (
    <div className="space-y-6 pb-16 max-w-4xl">
      <div className="flex items-center gap-3">
        <Link
          href="/owner/rooms"
          className="p-2 rounded-xl bg-white border border-violet-200 text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-sky-700">
            Inventory Expansion
          </span>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">
            List a New PG Accommodation
          </h2>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 text-xs">
        {/* Basic Property Details */}
        <div className="bg-white rounded-3xl p-6 border border-violet-200 space-y-4">
          <h3 className="font-extrabold text-sm text-slate-900 border-b border-violet-200 pb-2">
            1. Property Identity & Locality
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-500 mb-1 font-bold uppercase tracking-wider text-[10px]">
                Property Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Royal Crown Student Residency"
                className="w-full p-2.5 rounded-xl border border-violet-200 bg-white text-slate-900 focus:outline-none focus:border-sky-300"
              />
            </div>

            <div>
              <label className="block text-slate-500 mb-1 font-bold uppercase tracking-wider text-[10px]">
                Tagline / Pitch
              </label>
              <input
                type="text"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="e.g. Peaceful study sanctuary with pure veg thalis"
                className="w-full p-2.5 rounded-xl border border-violet-200 bg-white text-slate-900 focus:outline-none focus:border-sky-300"
              />
            </div>

            <div>
              <label className="block text-slate-500 mb-1 font-bold uppercase tracking-wider text-[10px]">
                Locality / Sector
              </label>
              <select
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-violet-200 bg-white text-slate-900 focus:outline-none focus:border-sky-300"
              >
                <option value="Sector 15">Sector 15, Chandigarh</option>
                <option value="Sector 22">Sector 22, Chandigarh</option>
                <option value="Sector 11">Sector 11, Chandigarh</option>
                <option value="Sector 35">Sector 35, Chandigarh</option>
                <option value="Sector 8">Sector 8, Chandigarh</option>
                <option value="Mohali">Mohali (Phase 7 / Sec 70)</option>
                <option value="Kharar">Kharar (CU Area)</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-500 mb-1 font-bold uppercase tracking-wider text-[10px]">
                Full Street Address
              </label>
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="e.g. House #1890, Sector 15-D"
                className="w-full p-2.5 rounded-xl border border-violet-200 bg-white text-slate-900 focus:outline-none focus:border-sky-300"
              />
            </div>
          </div>
        </div>

        {/* Financial & Room Capacities */}
        <div className="bg-white rounded-3xl p-6 border border-violet-200 space-y-4">
          <h3 className="font-extrabold text-sm text-slate-900 border-b border-violet-200 pb-2">
            2. Rent, Sharing & Capacity
          </h3>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-slate-500 mb-1 font-bold uppercase tracking-wider text-[10px]">
                Monthly Rent (₹)
              </label>
              <input
                type="number"
                required
                min={3000}
                max={25000}
                value={monthlyRent}
                onChange={(e) => setMonthlyRent(Number(e.target.value))}
                className="w-full p-2.5 rounded-xl border border-violet-200 bg-white text-slate-900 focus:outline-none focus:border-sky-300"
              />
            </div>

            <div>
              <label className="block text-slate-500 mb-1 font-bold uppercase tracking-wider text-[10px]">
                Security Deposit (₹)
              </label>
              <input
                type="number"
                required
                value={securityDeposit}
                onChange={(e) => setSecurityDeposit(Number(e.target.value))}
                className="w-full p-2.5 rounded-xl border border-violet-200 bg-white text-slate-900 focus:outline-none focus:border-sky-300"
              />
            </div>

            <div>
              <label className="block text-slate-500 mb-1 font-bold uppercase tracking-wider text-[10px]">
                Total Beds Capacity
              </label>
              <input
                type="number"
                required
                value={totalBeds}
                onChange={(e) => setTotalBeds(Number(e.target.value))}
                className="w-full p-2.5 rounded-xl border border-violet-200 bg-white text-slate-900 focus:outline-none focus:border-sky-300"
              />
            </div>

            <div>
              <label className="block text-slate-500 mb-1 font-bold uppercase tracking-wider text-[10px]">
                Vacant Beds Available
              </label>
              <input
                type="number"
                required
                value={availableBeds}
                onChange={(e) => setAvailableBeds(Number(e.target.value))}
                className="w-full p-2.5 rounded-xl border border-violet-200 bg-white text-slate-900 focus:outline-none focus:border-sky-300"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block text-slate-500 mb-1 font-bold uppercase tracking-wider text-[10px]">
                Gender Policy
              </label>
              <select
                value={genderType}
                onChange={(e) => setGenderType(e.target.value as GenderType)}
                className="w-full p-2.5 rounded-xl border border-violet-200 bg-white text-slate-900"
              >
                <option value="boys">Boys PG Only</option>
                <option value="girls">Girls PG Only</option>
                <option value="co-ed">Co-ed Living</option>
              </select>
            </div>

          </div>
        </div>

        {/* Food & Mess: tenants filter and decide on this, so it is always asked */}
        <div className="rounded-3xl border border-orange-200 bg-orange-50/70 p-6 space-y-4">
          <h3 className="font-extrabold text-sm text-orange-900 border-b border-orange-200 pb-2">
            2b. Food &amp; Mess
          </h3>
          <p className="text-slate-700">Does your property serve food? Tenants see this while they search. You can upload the weekly menu right after listing.</p>
          <div role="radiogroup" aria-label="Does this property have a mess" className="grid gap-2 sm:grid-cols-2">
            {([[true, 'Yes, we have a mess', 'Meals are served at the property'], [false, 'No food provided', 'Residents arrange their own food']] as const).map(([v, t, h]) => (
              <button key={String(v)} type="button" role="radio" aria-checked={mealsIncluded === v} onClick={() => { setMealsIncluded(v); if (v && foodOptions === 'self-cooking') setFoodOptions('vegetarian'); if (!v) setFoodOptions('self-cooking'); }}
                className={`rounded-xl border-2 p-3 text-left ${mealsIncluded === v ? 'border-orange-500 bg-white shadow' : 'border-orange-200 bg-white/60 hover:border-orange-300'}`}>
                <p className="text-sm font-extrabold text-slate-900">{t}</p><p className="text-[11px] text-slate-600">{h}</p>
              </button>
            ))}
          </div>
          {mealsIncluded ? (
            <div className="space-y-3">
              <div>
                <p className="mb-1.5 font-bold text-slate-800">What food does the mess serve?</p>
                <div role="radiogroup" aria-label="Food type" className="grid gap-2 sm:grid-cols-3">
                  {([['vegetarian', 'Pure veg', 'Only vegetarian'], ['both-allowed', 'Veg & non-veg', 'Both are served'], ['non-vegetarian', 'Non-veg', 'Non-vegetarian food']] as const).map(([v, t, h]) => (
                    <button key={v} type="button" role="radio" aria-checked={foodOptions === v} onClick={() => setFoodOptions(v)} className={`rounded-xl border-2 p-2.5 text-left ${foodOptions === v ? 'border-orange-500 bg-white shadow' : 'border-orange-200 bg-white/60 hover:border-orange-300'}`}>
                      <p className="text-sm font-extrabold text-slate-900">{t}</p><p className="text-[11px] text-slate-600">{h}</p>
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-1.5 font-bold text-slate-800">Meals served</p>
                <div className="flex flex-wrap gap-2">{(['breakfast', 'lunch', 'snacks', 'dinner'] as const).map((m) => <label key={m} className={`cursor-pointer rounded-full border px-3 py-1 font-bold capitalize ${messMeals.includes(m) ? 'border-orange-500 bg-orange-500 text-white' : 'border-orange-200 bg-white text-orange-800'}`}><input type="checkbox" className="sr-only" checked={messMeals.includes(m)} onChange={() => setMessMeals((x) => (x.includes(m) ? x.filter((y) => y !== m) : [...x, m]))} />{m}</label>)}</div>
              </div>
              <label className="block max-w-xs"><span className="mb-1 block font-bold text-slate-800">Monthly mess charge (₹), if not in the rent</span>
                <input className="w-full p-2.5 rounded-xl border border-orange-200 bg-white text-slate-900" inputMode="numeric" value={messCharge} onChange={(e) => setMessCharge(e.target.value.replace(/\D/g, ''))} placeholder="Leave empty if included" /></label>
            </div>
          ) : (
            <label className="block max-w-sm"><span className="mb-1 block font-bold text-slate-800">Cooking on the premises</span>
              <select value={foodOptions} onChange={(e) => setFoodOptions(e.target.value as typeof foodOptions)} className="w-full p-2.5 rounded-xl border border-orange-200 bg-white text-slate-900">
                <option value="self-cooking">Residents can cook for themselves</option><option value="vegetarian">Vegetarian-only property</option><option value="both-allowed">Veg and non-veg allowed</option>
              </select></label>
          )}
          {foodError && <p role="alert" className="font-bold text-rose-700">{foodError}</p>}
        </div>

        {/* Amenities Selection */}
        <div className="bg-white rounded-3xl p-6 border border-violet-200 space-y-4">
          <h3 className="font-extrabold text-sm text-slate-900 border-b border-violet-200 pb-2">
            3. Amenities & Facilities Available
          </h3>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {amenityList.map((a) => {
              const active = selectedAmenities.includes(a);
              return (
                <button
                  type="button"
                  key={a}
                  onClick={() => toggleAmenity(a)}
                  className={`p-2.5 rounded-xl border text-left font-medium transition-all ${
                    active
                      ? 'bg-sky-100 border-sky-300 text-sky-700 font-bold'
                      : 'bg-white border-violet-200 text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span>{a}</span>
                    {active && <Check className="w-3.5 h-3.5 text-sky-700" />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Description & Contact */}
        <div className="bg-white rounded-3xl p-6 border border-violet-200 space-y-4">
          <h3 className="font-extrabold text-sm text-slate-900 border-b border-violet-200 pb-2">
            4. Description & Contact
          </h3>

          <div>
            <label className="block text-slate-500 mb-1 font-bold uppercase tracking-wider text-[10px]">
              Detailed Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Highlight proximity to university gates, peaceful study environment, food hygiene, etc."
              className="w-full p-2.5 rounded-xl border border-violet-200 bg-white text-slate-900 focus:outline-none focus:border-sky-300"
            />
          </div>
          <div>
            <label className="block text-slate-500 mb-1 font-bold uppercase tracking-wider text-[10px]">
              Property photos & documents (room photos, ownership proof)
            </label>
            <PhotoPicker photos={photos} onChange={setPhotos} max={6} dark />
            <p className="text-[10px] text-slate-600 mt-1">Admin reviews photos and ownership proof before the listing is marked verified.</p>
          </div>
        </div>

        {/* Submit */}
        <div className="flex justify-end gap-3 pt-2">
          <Link
            href="/owner/rooms"
            className="px-5 py-2.5 rounded-xl text-slate-500 hover:text-slate-900"
          >
            Cancel
          </Link>
          <button
            type="submit"
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold shadow-md shadow-teal-500/20 active:scale-95 transition-all"
          >
            <Sparkles className="w-4 h-4" />
            <span>Publish Property to Tenant Discovery</span>
          </button>
        </div>
      </form>
    </div>
  );
}
