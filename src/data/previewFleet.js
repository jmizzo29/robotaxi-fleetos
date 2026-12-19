import { cityById } from './robotaxiMarkets';

export function previewFleetForCity(cityId = 'austin') {
  const city = cityById(cityId === 'all' ? 'austin' : cityId);
  return [
    {
      id: 'preview-cab-1',
      preview: true,
      isReal: false,
      name: 'Sample Cybercab A',
      city: city.name,
      latitude: city.latitude + 0.018,
      longitude: city.longitude - 0.012,
      battery: 64,
      status: 'PARKED',
      revenue: 0,
    },
    {
      id: 'preview-cab-2',
      preview: true,
      isReal: false,
      name: 'Sample Cybercab B',
      city: city.name,
      latitude: city.latitude - 0.03,
      longitude: city.longitude + 0.02,
      battery: 28,
      status: 'ASLEEP',
      revenue: 0,
    },
  ];
}
