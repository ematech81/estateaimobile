// Values are sent to the API's `state` filter, which also matches the city
// field, so "Port Harcourt" works although it is a city.
export const POPULAR_STATES = ['Lagos', 'Abuja', 'Port Harcourt'];

export const NIGERIAN_STATES = [
  'Abia', 'Abuja', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno',
  'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'Gombe', 'Imo', 'Jigawa', 'Kaduna',
  'Kano', 'Katsina', 'Kebbi', 'Kogi', 'Kwara', 'Lagos', 'Nasarawa', 'Niger', 'Ogun', 'Ondo',
  'Osun', 'Oyo', 'Plateau', 'Rivers', 'Sokoto', 'Taraba', 'Yobe', 'Zamfara',
];

export function stateLabel(state: string): string {
  return state === 'Abuja' ? 'Abuja (FCT)' : state;
}
