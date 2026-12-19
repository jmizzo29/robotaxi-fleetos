/**
 * Market bulletins and hub reference points.
 * These are published reports and permits, not live Tesla telemetry.
 * Each item carries a date, a source, and whether it is confirmed or reported.
 */

export const MARKET_CITIES = [
  { id: 'austin', name: 'Austin', state: 'TX', latitude: 30.2672, longitude: -97.7431 },
  { id: 'miami', name: 'Miami', state: 'FL', latitude: 25.7617, longitude: -80.1918 },
  { id: 'orlando', name: 'Orlando', state: 'FL', latitude: 28.5383, longitude: -81.3792 },
  { id: 'phoenix', name: 'Phoenix', state: 'AZ', latitude: 33.4484, longitude: -112.074 },
];

export const MARKET_BULLETINS = [
  {
    id: 'austin-round-rock-pause',
    cityId: 'austin',
    title: 'Round Rock and Pflugerville service paused',
    detail: 'After a Cybercab hit a guardrail on RM 620 on Dec 15, Tesla paused Robotaxi service in Round Rock and Pflugerville. Tesla has not said when those suburbs reopen.',
    date: '2026-12-16',
    dateLabel: 'Dec 16, 2026',
    source: 'Electrek, KXAN, Round Rock Police',
    status: 'reported',
    statusLabel: 'Reported',
    tone: 'caution',
  },
  {
    id: 'austin-45mph',
    cityId: 'austin',
    title: 'Roads at 45 mph and faster restricted',
    detail: 'Riders report Robotaxi trips avoiding roads with a 45 mph or higher limit. That split Austin from Round Rock. Tesla has not published this as a formal rule.',
    date: '2026-12-17',
    dateLabel: 'Dec 17, 2026',
    source: 'Not a Tesla App, rider reports',
    status: 'reported',
    statusLabel: 'Reported',
    tone: 'caution',
  },
  {
    id: 'miami-five-dollar',
    cityId: 'miami',
    title: 'Cybercab rides launched at $5',
    detail: 'Tesla started driverless Cybercab rides in Miami on Dec 10. Launch rides were priced at $5. Treat that as a promo fare, not a lasting rate.',
    date: '2026-12-10',
    dateLabel: 'Dec 10, 2026',
    source: 'Teslarati',
    status: 'reported',
    statusLabel: 'Reported',
    tone: 'info',
  },
  {
    id: 'miami-125-sqmi',
    cityId: 'miami',
    title: 'Service area expanded to about 125 sq mi',
    detail: 'On Dec 7 Tesla more than doubled the Miami Robotaxi zone, adding Miami Beach, Hialeah, Sweetwater, and South Miami. Airport terminals still have no pickup.',
    date: '2026-12-07',
    dateLabel: 'Dec 7, 2026',
    source: 'EVXL, Robotaxi Tracker',
    status: 'reported',
    statusLabel: 'Reported',
    tone: 'info',
  },
  {
    id: 'orlando-hub-permit',
    cityId: 'orlando',
    title: 'Robotaxi hub permit at 7312 Kingspointe Parkway',
    detail: 'The City of Orlando issued building permit BLD2026-16883 on Dec 9 for about 87,978 sq ft of work labeled Tesla Orlando Robotaxi Hub. Permits are open. Tesla has not announced an opening date.',
    date: '2026-12-09',
    dateLabel: 'Dec 9, 2026',
    source: 'City of Orlando permits, WESH',
    status: 'confirmed',
    statusLabel: 'Permit on file',
    tone: 'info',
  },
  {
    id: 'phoenix-driverless-testing',
    cityId: 'phoenix',
    title: 'Driverless testing approval reported',
    detail: 'Reports say Arizona cleared Tesla for driverless testing. The confirmation came through a third-party inquiry, not a Tesla announcement. Paid public rides have no launch date.',
    date: '2026-12-17',
    dateLabel: 'Dec 17, 2026',
    source: 'Drive Tesla, Arizona DMV reports',
    status: 'unconfirmed',
    statusLabel: 'Reported, unconfirmed',
    tone: 'caution',
  },
];

export const ROBOTAXI_HUBS = [
  {
    id: 'orlando-kingspointe',
    cityId: 'orlando',
    name: 'Orlando Robotaxi Hub',
    address: '7312 Kingspointe Parkway, Orlando, FL',
    latitude: 28.463308,
    longitude: -81.441478,
    kind: 'hub',
    status: 'permitted',
    statusLabel: 'Permit on file',
    detail: 'About 87,978 sq ft. Building permit issued Dec 9, 2026. Not confirmed open.',
    source: 'City of Orlando permit BLD2026-16883',
    dateLabel: 'Dec 9, 2026',
  },
  {
    id: 'austin-ben-white',
    cityId: 'austin',
    name: 'Austin Robotaxi hub',
    address: '5900 E Ben White Blvd, Austin, TX',
    latitude: 30.213485,
    longitude: -97.717196,
    kind: 'hub',
    status: 'reported',
    statusLabel: 'Reported reference',
    detail: 'Public reports tie this East Ben White site to Austin Robotaxi staging, charging, and cleaning.',
    source: 'Texas licensing records, We Talk Tesla',
    dateLabel: 'Jul 12, 2026',
  },
  {
    id: 'austin-st-elmo',
    cityId: 'austin',
    name: 'Austin Robotaxi Superchargers',
    address: '405 E St Elmo Rd, Austin, TX',
    latitude: 30.2214,
    longitude: -97.7612,
    kind: 'charger',
    status: 'reported',
    statusLabel: 'Reported open',
    detail: 'Tesla Charging posted private Robotaxi-only Superchargers in Austin on Dec 14, 2026.',
    source: 'Tesla Charging, Teslarati',
    dateLabel: 'Dec 14, 2026',
  },
  {
    id: 'miami-doral',
    cityId: 'miami',
    name: 'Miami Doral depot',
    address: '9950 NW 25th St, Doral, FL',
    latitude: 25.795779,
    longitude: -80.357621,
    kind: 'hub',
    status: 'reported',
    statusLabel: 'Reported reference',
    detail: 'Tesla Doral is listed for Robotaxi parking and cleaning. This is a reference pin, not a live occupancy feed.',
    source: 'Tesla location listing, first-responder training reports',
    dateLabel: '2026',
  },
];

export function cityById(cityId) {
  return MARKET_CITIES.find((city) => city.id === cityId) || MARKET_CITIES[0];
}

export function cityIdFromName(value) {
  const raw = String(value || '').toLowerCase();
  const match = MARKET_CITIES.find((city) => raw.includes(city.id) || raw.includes(city.name.toLowerCase()));
  return match?.id || null;
}

export function bulletinsForCity(cityId, { allCities = false } = {}) {
  if (allCities || !cityId || cityId === 'all') return MARKET_BULLETINS;
  return MARKET_BULLETINS.filter((item) => item.cityId === cityId);
}

export function hubsForCity(cityId, { allCities = false } = {}) {
  if (allCities || !cityId || cityId === 'all') return ROBOTAXI_HUBS;
  return ROBOTAXI_HUBS.filter((hub) => hub.cityId === cityId);
}

export function rolloutForCity(cityId) {
  const city = cityById(cityId);
  const bulletins = bulletinsForCity(city.id);
  const hubs = hubsForCity(city.id);
  const headlines = {
    austin: 'Paid Robotaxi rides are running, with a post-crash pause in the north suburbs.',
    miami: 'Cybercab rides launched Dec 10. Launch fare was $5. Zone is about 125 sq mi.',
    orlando: 'Paid Robotaxi rides are running. A hub permit is on file; the hub is not confirmed open.',
    phoenix: 'Named as a next market. Driverless testing approval is reported, not confirmed by Tesla.',
  };
  return {
    city,
    headline: headlines[city.id],
    bulletins,
    hubs,
    sourceNote: 'Market notes are dated public reports. They are not live Tesla telemetry.',
  };
}
