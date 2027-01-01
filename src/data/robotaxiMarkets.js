/**
 * Market bulletins and hub reference points.
 * These are published reports and permits, not live Tesla telemetry.
 * Each item carries a date, a source, and whether it is confirmed or reported.
 */

export const MARKET_CITIES = [
  { id: 'austin', name: 'Austin', state: 'TX', latitude: 30.2672, longitude: -97.7431 },
  { id: 'dallas', name: 'Dallas', state: 'TX', latitude: 32.7767, longitude: -96.797 },
  { id: 'miami', name: 'Miami', state: 'FL', latitude: 25.7617, longitude: -80.1918 },
  { id: 'orlando', name: 'Orlando', state: 'FL', latitude: 28.5383, longitude: -81.3792 },
  { id: 'tampa', name: 'Tampa', state: 'FL', latitude: 27.9506, longitude: -82.4572 },
  { id: 'phoenix', name: 'Phoenix', state: 'AZ', latitude: 33.4484, longitude: -112.074 },
];

export const MARKET_BULLETINS = [
  {
    id: 'austin-round-rock-partial',
    cityId: 'austin',
    title: 'Round Rock service partially resumed',
    detail: 'After the Dec 15 Cybercab crash, Tesla paused Round Rock and Pflugerville. By Dec 19–20, riders could book some Round Rock destinations again while others stayed blocked. Tesla has not published a full reopen.',
    date: '2026-12-20',
    dateLabel: 'Dec 20, 2026',
    source: 'Drive Tesla, rider screenshots',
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
    id: 'dallas-cybercab-rides',
    cityId: 'dallas',
    title: 'Cybercab rides running since Nov 19',
    detail: 'Tesla opened public Cybercab rides in Dallas on Nov 19, 2026. Riders book in the Robotaxi app. This is a dated market note, not a live fleet feed.',
    date: '2026-11-19',
    dateLabel: 'Nov 19, 2026',
    source: 'Tesla Robotaxi, Teslarati, InsideEVs',
    status: 'reported',
    statusLabel: 'Reported',
    tone: 'info',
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
    id: 'tampa-driverless',
    cityId: 'tampa',
    title: 'Driverless Robotaxi service running',
    detail: 'Tesla launched driverless Robotaxi rides in Tampa on Jul 21, 2026, using Model Ys. Launch coverage centered on downtown, Ybor City, Tampa Heights, and West Tampa. Airport and most suburbs were outside that first zone.',
    date: '2026-07-21',
    dateLabel: 'Jul 21, 2026',
    source: 'Tesla Robotaxi, FOX 13, WFLA, Reuters',
    status: 'reported',
    statusLabel: 'Reported',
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

export const MARKET_NATIONAL_NOTES = [
  {
    id: 'cybercab-first-delivery',
    cityId: 'national',
    title: 'First private Cybercab handover not yet confirmed',
    detail: 'Personal Cybercab orders remain invite-only. Wiring instructions began going out Dec 20. Tesla app 4.64.0 added Cybercab support the same day. A first private delivery has not been confirmed.',
    date: '2026-12-20',
    dateLabel: 'Dec 20, 2026',
    source: 'Buyer reports, Not a Tesla App, Tesla app changelog',
    status: 'reported',
    statusLabel: 'Reported',
    tone: 'info',
  },
  {
    id: 'california-driverless-permit',
    cityId: 'national',
    title: 'California driverless testing permit applied',
    detail: 'Tesla applied for a California driverless testing permit on Dec 16. Bay Area Robotaxi rides still use a safety driver.',
    date: '2026-12-16',
    dateLabel: 'Dec 16, 2026',
    source: 'California DMV, TechCrunch, Bloomberg, Reuters',
    status: 'confirmed',
    statusLabel: 'Application on file',
    tone: 'info',
  },
  {
    id: 'nhtsa-aq26-002',
    cityId: 'national',
    title: 'NHTSA Cybercab certification audit still open',
    detail: 'NHTSA audit AQ26-002, covering how Tesla certified the Cybercab, has been open since Sep 3, 2026. No public close has been announced as of Dec 21.',
    date: '2026-12-21',
    dateLabel: 'Dec 21, 2026',
    source: 'NHTSA Office of Defects Investigation',
    status: 'confirmed',
    statusLabel: 'Open audit',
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
  {
    id: 'tampa-dale-mabry',
    cityId: 'tampa',
    name: 'Tampa private Robotaxi hub',
    address: '4636 N Dale Mabry Hwy, Tampa, FL 33614',
    latitude: 27.985922,
    longitude: -82.506454,
    kind: 'hub',
    status: 'planned',
    statusLabel: 'Planned · private',
    detail: '48 V4 stalls filed Nov 30, 2026 and still in plan review. Tesla private fleet only — not open to the public or private owners.',
    source: '@RobotaxiRadar on X',
    dateLabel: 'Dec 21, 2026',
  },
  {
    id: 'tampa-w-nassau',
    cityId: 'tampa',
    name: 'Tampa Airport private Robotaxi hub (pre-app)',
    address: '5102 W Nassau St, Tampa, FL 33607',
    latitude: 27.954138,
    longitude: -82.530371,
    kind: 'hub',
    status: 'planned',
    statusLabel: 'Pre-application · private',
    detail: '48 V4 stalls in early pre-application talks about 2 miles south of Tampa International Airport (no construction permit filed yet). Private use only — not open to the public or private owners.',
    source: '@RobotaxiRadar on X',
    dateLabel: 'Dec 23, 2026',
  },
  {
    id: 'las-vegas-fremont',
    cityId: 'las-vegas',
    name: 'Las Vegas private Robotaxi depot',
    address: '3338 Fremont St, Las Vegas, NV 89104',
    latitude: 36.146226,
    longitude: -115.102970,
    kind: 'hub',
    status: 'planned',
    statusLabel: 'Approved · private',
    detail: 'County-approved Dec 15, 2026: 48 EV charging stalls within a 273-space fleet/storage lot. Tesla fleet depot, not a public charger, and not yet built. Needs a Certificate of Compliance before it can open.',
    source: '@RobotaxiRadar on X',
    dateLabel: 'Dec 15, 2026',
  },
];

export const SERVICE_ZONE_STATUS = {
  austin: { id: 'live', label: 'Live' },
  dallas: { id: 'live', label: 'Live' },
  miami: { id: 'live', label: 'Live' },
  orlando: { id: 'live', label: 'Live' },
  tampa: { id: 'live', label: 'Live' },
  phoenix: { id: 'testing', label: 'Testing' },
};

export function cityById(cityId) {
  return MARKET_CITIES.find((city) => city.id === cityId) || MARKET_CITIES[0];
}

export function serviceZoneForCity(cityId) {
  return SERVICE_ZONE_STATUS[cityId] || { id: 'planned', label: 'Planned' };
}

export function marketPlaceName(cityId) {
  if (cityId === 'national') return 'National';
  return cityById(cityId).name;
}

export function cityIdFromName(value) {
  const raw = String(value || '').toLowerCase();
  const match = MARKET_CITIES.find((city) => raw.includes(city.id) || raw.includes(city.name.toLowerCase()));
  return match?.id || null;
}

export function bulletinsForCity(cityId, { allCities = false } = {}) {
  if (allCities || !cityId || cityId === 'all') return [...MARKET_BULLETINS, ...MARKET_NATIONAL_NOTES];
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
    austin: 'Paid Robotaxi rides are running. Round Rock service partially resumed Dec 19–20; some destinations remain blocked.',
    dallas: 'Cybercab rides have been running since Nov 19.',
    miami: 'Cybercab rides launched Dec 10. Launch fare was $5. Zone is about 125 sq mi.',
    orlando: 'Paid Robotaxi rides are running. A hub permit is on file; the hub is not confirmed open.',
    tampa: 'Driverless Robotaxi service is running. Five private Tesla charging hubs (88–136 stalls) are in planning or early review around Tampa and are not open to private owners.',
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
