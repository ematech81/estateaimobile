// Values are sent to the API's `state` filter, which also matches the city
// field, so "Port Harcourt" works although it is a city.
export const POPULAR_STATES = ['Lagos', 'Abuja', 'Port Harcourt'];

export const NIGERIAN_STATES = [
  'Abia', 'Abuja', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno',
  'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'Gombe', 'Imo', 'Jigawa', 'Kaduna',
  'Kano', 'Katsina', 'Kebbi', 'Kogi', 'Kwara', 'Lagos', 'Nasarawa', 'Niger', 'Ogun', 'Ondo',
  'Osun', 'Oyo', 'Plateau', 'Rivers', 'Sokoto', 'Taraba', 'Yobe', 'Zamfara',
];

// Shown under each state so people can find it by its best-known city.
export const STATE_CAPITALS: Record<string, string> = {
  Abia: 'Umuahia', Adamawa: 'Yola', 'Akwa Ibom': 'Uyo', Anambra: 'Awka', Bauchi: 'Bauchi', Bayelsa: 'Yenagoa',
  Benue: 'Makurdi', Borno: 'Maiduguri', 'Cross River': 'Calabar', Delta: 'Asaba', Ebonyi: 'Abakaliki',
  Edo: 'Benin City', Ekiti: 'Ado-Ekiti', Enugu: 'Enugu', Gombe: 'Gombe', Imo: 'Owerri', Jigawa: 'Dutse',
  Kaduna: 'Kaduna', Kano: 'Kano', Katsina: 'Katsina', Kebbi: 'Birnin Kebbi', Kogi: 'Lokoja', Kwara: 'Ilorin',
  Lagos: 'Ikeja', Nasarawa: 'Lafia', Niger: 'Minna', Ogun: 'Abeokuta', Ondo: 'Akure', Osun: 'Osogbo',
  Oyo: 'Ibadan', Plateau: 'Jos', Rivers: 'Port Harcourt', Sokoto: 'Sokoto', Taraba: 'Jalingo', Yobe: 'Damaturu',
  Zamfara: 'Gusau',
};

export function stateLabel(state: string): string {
  return state === 'Abuja' ? 'Abuja (FCT)' : state;
}
