/* Journey content for the homepage "How it works" tabs.
   Tenant journeys have 10 steps written from what the prototype does. If your original prompts PDF words them
   differently, edit the arrays here: the tab UI renders any number of steps. [title, text, sample rows] */
export type Step = { title: string; text: string; rows: string[] };
export type Journey = { id: string; label: string; blurb: string; steps: Step[] };

export const JOURNEYS: Journey[] = [
  {
    id: 'searching', label: 'Tenant: searching', blurb: 'From first search to moving in.',
    steps: [
      { title: 'Explore PGs', text: 'Search by location and filter by rent, sharing type and facilities.', rows: ['PGs in Chandigarh, under ₹12,000', '3 sharing, Wi-Fi, meals'] },
      { title: 'Create your profile', text: 'Answer a short quiz on budget, distance and daily routine so scores fit you.', rows: ['Budget: ₹6,000 to ₹10,000', 'Sleep: night owl'] },
      { title: 'Save and compare', text: 'Heart your favourites and compare up to three PGs side by side.', rows: ['Saved: 4 PGs', 'Comparing: 3 PGs'] },
      { title: 'Check the room fit', text: 'Each PG gets a room score from budget, distance, sharing type, amenities and lifestyle.', rows: ['Room fit: 86%', 'Within budget, 1.2 km from campus'] },
      { title: 'Find your roommate', text: 'See roommate scores with the reasons behind them before you share a room.', rows: ['Aarav and Kabir: 89%', 'Sleep, food and budget align'] },
      { title: 'Send an enquiry', text: 'Ask the owner or manager about a bed and pick a visit slot.', rows: ['Enquiry sent', 'Visit: Saturday, 11 am'] },
      { title: 'Chat and confirm', text: 'Messages stay in one thread until the owner accepts.', rows: ['Owner: Yes, a bed is free', 'Status: accepted'] },
      { title: 'Get a bed allocated', text: 'Management places you in a vacant bed, ideally next to a compatible roommate.', rows: ['Room 204, Bed B', 'Suggested fit: 89%'] },
      { title: 'Sign documents and move in', text: 'Upload your ID, get the rental agreement, then your account becomes your resident space.', rows: ['Agreement: ready', 'Resident dashboard unlocked'] },
      { title: 'Review enquiry history', text: 'Every enquiry and visit stays in your history.', rows: ['3 enquiries', '1 accepted'] },
    ],
  },
  {
    id: 'staying', label: 'Tenant: already staying', blurb: 'Everything while you live there.',
    steps: [
      { title: 'See your stay', text: 'Your PG, room, bed and roommate on one screen.', rows: ['Room 204, Bed B', 'Roommate: Kabir'] },
      { title: 'Keep your documents', text: 'Upload your ID, download the rental agreement and see what is verified.', rows: ['Aadhaar (last 4: 4821): verified', 'Rental agreement: ready'] },
      { title: 'Track rent', text: 'See what is due and what you have paid.', rows: ['Rent: ₹8,500', 'Balance shown on your dashboard'] },
      { title: 'Message management', text: 'Talk to your owner or manager without sharing phone numbers.', rows: ['Manager: Check-in done', 'New message'] },
      { title: 'Raise a complaint', text: 'Describe the problem and send it to management.', rows: ['Category: Electrical', 'Fan not working'] },
      { title: 'Follow the repair', text: 'Watch it move from new to assigned to resolved.', rows: ['Fan repair: in progress', 'Technician assigned'] },
      { title: 'Review your stay', text: 'Rate the place once you have lived there.', rows: ['Your rating: 4 of 5', 'Posted'] },
      { title: 'Get notifications', text: 'Bell alerts for messages, repairs, rent and document updates.', rows: ['Repair update', 'New message'] },
      { title: 'Request checkout', text: 'Ask to leave; once approved the bed frees up and your history is saved.', rows: ['Checkout: pending approval', 'History: 1 stay'] },
      { title: 'Keep your history', text: 'After checkout your stay, payments and documents stay in Accommodation History.', rows: ['Stay archived', 'Documents kept'] },
    ],
  },
  {
    id: 'owner', label: 'Owner', blurb: 'List, approve and oversee.',
    steps: [
      { title: 'Add your PG', text: 'List rooms, rent, facilities and photos.', rows: ['Rent: ₹8,500 per month', 'Wi-Fi, meals, laundry'] },
      { title: 'Get verified', text: 'Listings are checked by admin before they show to tenants.', rows: ['Status: under review', 'Then: live'] },
      { title: 'Handle enquiries', text: 'Review requests from people who want to stay.', rows: ['New enquiry: Aarav', 'Visit: Saturday, 11 am'] },
      { title: 'Manage your team', text: 'Add managers and give each one a property.', rows: ['Manager: Green Nest PG', 'Status: active'] },
      { title: 'Watch occupancy', text: 'See residents, vacant beds and complaints.', rows: ['3 beds free', '2 complaints open'] },
    ],
  },
  {
    id: 'manager', label: 'Manager', blurb: 'Run the day to day.',
    steps: [
      { title: 'Check the property', text: 'Open your assigned PG and see what needs attention.', rows: ['2 open complaints', '3 vacant beds'] },
      { title: 'Allocate beds', text: 'Place a resident in a vacant bed with a suggested roommate fit.', rows: ['Room 102, Bed A: vacant', 'Suggested: 89% roommate fit'] },
      { title: 'Manage residents', text: 'Profiles, documents and rent for everyone staying.', rows: ['12 residents', '2 documents to verify'] },
      { title: 'Resolve complaints', text: 'Update each complaint as work moves ahead.', rows: ['Fan repair: assigned', 'Water leak: new'] },
    ],
  },
];
