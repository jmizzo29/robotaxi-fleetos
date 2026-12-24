/**
 * Day 1 Ready Fleet Checklist — practical owner steps Tesla does not solve.
 * Guidance is planning copy, not legal, tax, or insurance advice.
 */

import { cityById, MARKET_CITIES } from '../data/robotaxiMarkets';

export const DAY_ONE_ITEM_IDS = [
  'insurance',
  'entity',
  'localRules',
  'charging',
  'crew',
  'costs',
];

export const DAY_ONE_ITEM_COUNT = DAY_ONE_ITEM_IDS.length;

export const DAY_ONE_HONESTY =
  'Planning checklist — not legal, tax, or insurance advice. Confirm with licensed professionals and local agencies before commercial launch.';

export const DAY_ONE_PLANNING_LABEL =
  'Sample / planning — saved on this device.';

export const DAY_ONE_VERIFY_NOTE = 'Verify before commercial launch.';

const CITY_IDS = new Set(MARKET_CITIES.map((city) => city.id));

export function resolveReadinessPlace(homeCity) {
  const raw = String(homeCity || '').toLowerCase();
  if (raw === 'california' || raw === 'ca') {
    return {
      cityId: 'california',
      cityName: 'California',
      state: 'CA',
      badge: 'California, CA',
      knownMarket: false,
    };
  }
  if (!raw || raw === 'all' || !CITY_IDS.has(raw)) {
    return {
      cityId: 'us',
      cityName: 'United States',
      state: 'US',
      badge: 'United States',
      knownMarket: false,
    };
  }
  const city = cityById(raw);
  return {
    cityId: city.id,
    cityName: city.name,
    state: city.state,
    badge: `${city.name}, ${city.state}`,
    knownMarket: true,
  };
}

function insuranceGuidance(place) {
  const ask = 'Ask a commercial auto broker whether a policy covers paid rides, driverless or ride-hail use, and physical damage while the car is earning.';
  const personal = 'Personal auto policies typically exclude paid commercial rides.';

  if (place.state === 'FL') {
    return `${personal} Florida TNC rules in Fla. Stat. § 627.748 require primary coverage that recognizes paid rides, including a $1 million liability floor during a prearranged ride. ${ask} ${DAY_ONE_VERIFY_NOTE}`;
  }
  if (place.state === 'TX') {
    return `${personal} Texas TNC insurance sits in Occupations Code ch. 2402 and Insurance Code ch. 1954. Automated motor vehicles are treated as TNC drivers for those coverage rules. ${ask} ${DAY_ONE_VERIFY_NOTE}`;
  }
  if (place.state === 'AZ') {
    return `${personal} Arizona TNC financial responsibility is in A.R.S. § 28-4038. A personal policy is not required to cover TNC use unless it expressly says so. ${ask} ${DAY_ONE_VERIFY_NOTE}`;
  }
  if (place.state === 'CA') {
    return `${personal} California TNC insurance is CPUC-regulated. Paid autonomous passenger service is a separate CPUC charter-party and AV program, not a standard TNC. Ask a broker about commercial AV or livery coverage. ${DAY_ONE_VERIFY_NOTE}`;
  }
  return `${personal} Most states require TNC, livery, or commercial coverage before a car can carry paid riders. ${ask} ${DAY_ONE_VERIFY_NOTE}`;
}

function localRulesGuidance(place) {
  if (place.cityId === 'orlando') {
    return `Orlando sits under Florida’s statewide TNC framework in Fla. Stat. § 627.748. At Orlando International Airport (MCO), TNCs pick up under a Greater Orlando Aviation Authority operating agreement, not a walk-up curb permit. Confirm whether a private Robotaxi owner needs a separate MCO permit or agreement. ${DAY_ONE_VERIFY_NOTE}`;
  }
  if (place.cityId === 'tampa') {
    return `Tampa sits under Florida’s statewide TNC framework in Fla. Stat. § 627.748. Check Tampa International Airport (TPA) ground-transportation rules before any paid airport pickup. ${DAY_ONE_VERIFY_NOTE}`;
  }
  if (place.cityId === 'miami') {
    return `Miami sits under Florida’s statewide TNC framework in Fla. Stat. § 627.748. Public Robotaxi reports say Miami airport terminals still have no pickup. Check Miami International Airport (MIA) commercial ground-transportation rules before planning airport trips. ${DAY_ONE_VERIFY_NOTE}`;
  }
  if (place.cityId === 'austin') {
    return `Texas TNC rules are statewide under Occupations Code ch. 2402, overseen by TDLR. Check Austin-Bergstrom International Airport (AUS) ground-transportation permits before any paid airport pickup. ${DAY_ONE_VERIFY_NOTE}`;
  }
  if (place.cityId === 'dallas') {
    return `Texas TNC rules are statewide under Occupations Code ch. 2402, overseen by TDLR. Check Dallas Love Field (DAL) and DFW commercial pickup rules before any paid airport trip. ${DAY_ONE_VERIFY_NOTE}`;
  }
  if (place.cityId === 'phoenix') {
    return `Arizona TNC permits and insurance sit in A.R.S. Title 28. Check Phoenix Sky Harbor (PHX) commercial ground-transportation rules. Paid public Robotaxi rides in Phoenix have no Tesla-confirmed launch date. ${DAY_ONE_VERIFY_NOTE}`;
  }
  if (place.state === 'CA' || place.cityId === 'california') {
    return `California regulates paid autonomous passenger service through the CPUC charter-party and AV programs, plus a California DMV AV permit. That path is separate from ordinary TNC rules. Confirm airport rules for the airports you plan to serve. ${DAY_ONE_VERIFY_NOTE}`;
  }
  if (place.state === 'FL') {
    return `Florida TNC rules in Fla. Stat. § 627.748 apply statewide. Check your city’s business rules and the nearest airport’s commercial pickup permit. ${DAY_ONE_VERIFY_NOTE}`;
  }
  if (place.state === 'TX') {
    return `Texas TNC rules in Occupations Code ch. 2402 apply statewide. Check your city’s business rules and the nearest airport’s commercial pickup permit. ${DAY_ONE_VERIFY_NOTE}`;
  }
  if (place.state === 'AZ') {
    return `Arizona TNC rules in A.R.S. Title 28 apply statewide. Check your city’s business rules and the nearest airport’s commercial pickup permit. ${DAY_ONE_VERIFY_NOTE}`;
  }
  return `Check your city business license, your state’s TNC or autonomous-vehicle rules, and airport ground-transportation permits for paid pickups. ${DAY_ONE_VERIFY_NOTE}`;
}

export function dayOneChecklistItems(homeCity) {
  const place = resolveReadinessPlace(homeCity);
  return [
    {
      id: 'insurance',
      title: 'Commercial insurance',
      auto: false,
      guidance: insuranceGuidance(place),
    },
    {
      id: 'entity',
      title: 'LLC & business bank account',
      auto: false,
      guidance: 'Set up an LLC or similar entity, get an EIN, and open dedicated business checking so vehicle costs and future ride revenue stay clean for taxes.',
    },
    {
      id: 'localRules',
      title: 'City & airport rules',
      auto: false,
      guidance: localRulesGuidance(place),
    },
    {
      id: 'charging',
      title: 'Home charging capacity',
      auto: false,
      guidance: 'Plan a dedicated Level 2 circuit, typically 48A at 240V, so the car can recover overnight and turn around for the next day.',
    },
    {
      id: 'crew',
      title: 'Cleaning & rescue plan',
      auto: false,
      guidance: 'Name who handles a quick cabin reset and who can recover a stuck car when you are busy or away. Crew Handoff can share a cleaner or rescue card with no Tesla login.',
    },
    {
      id: 'costs',
      title: 'Monthly costs entered',
      auto: true,
      guidance: 'Save your real monthly costs in the Cost & Break-Even Ledger. This item checks itself once those numbers are saved on this device.',
    },
  ];
}

export function isDayOneItemReady(itemId, { checked = {}, costLedgerConfigured = false } = {}) {
  if (itemId === 'costs') return costLedgerConfigured === true;
  return checked[itemId] === true;
}

export function buildReadinessScore({
  checked = {},
  costLedgerConfigured = false,
} = {}) {
  const readyCount = DAY_ONE_ITEM_IDS.filter((id) => (
    isDayOneItemReady(id, { checked, costLedgerConfigured })
  )).length;
  const percent = Math.round((readyCount / DAY_ONE_ITEM_COUNT) * 100);
  return {
    readyCount,
    total: DAY_ONE_ITEM_COUNT,
    percent,
    label: `${readyCount} of ${DAY_ONE_ITEM_COUNT} ready · ${percent}%`,
  };
}

export function sanitizeDayOneNote(value) {
  return String(value || '').replace(/\s+/g, ' ').trim().slice(0, 120);
}
