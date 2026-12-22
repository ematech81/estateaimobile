import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import type { ColorValue } from 'react-native';

// The same Material Symbols the website uses (SF Symbols on iOS).
const ICONS = {
  search: { ios: 'magnifyingglass', android: 'search', web: 'search' },
  dashboard: { ios: 'square.grid.2x2', android: 'dashboard', web: 'dashboard' },
  stats: { ios: 'chart.bar', android: 'bar_chart', web: 'bar_chart' },
  account: { ios: 'person', android: 'person', web: 'person' },
  home: { ios: 'house.fill', android: 'home', web: 'home' },
  chevronRight: { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
  verified: { ios: 'checkmark.seal.fill', android: 'verified', web: 'verified' },
  star: { ios: 'star.fill', android: 'star', web: 'star' },
  location: { ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' },
  image: { ios: 'photo', android: 'image', web: 'image' },
  info: { ios: 'info.circle', android: 'info', web: 'info' },
  business: { ios: 'building.2', android: 'domain', web: 'domain' },
  call: { ios: 'phone', android: 'call', web: 'call' },
  mail: { ios: 'envelope', android: 'mail', web: 'mail' },
  add: { ios: 'plus', android: 'add', web: 'add' },
  chevronDown: { ios: 'chevron.down', android: 'keyboard_arrow_down', web: 'keyboard_arrow_down' },
  sparkle: { ios: 'sparkles', android: 'auto_awesome', web: 'auto_awesome' },
  globe: { ios: 'globe', android: 'public', web: 'public' },
  bookmark: { ios: 'bookmark', android: 'bookmark_add', web: 'bookmark_add' },
  bell: { ios: 'bell', android: 'notifications_active', web: 'notifications_active' },
  bed: { ios: 'bed.double', android: 'bed', web: 'bed' },
  bath: { ios: 'bathtub', android: 'bathtub', web: 'bathtub' },
  area: { ios: 'ruler', android: 'square_foot', web: 'square_foot' },
  check: { ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' },
  close: { ios: 'xmark', android: 'close', web: 'close' },
} satisfies Record<string, SymbolViewProps['name']>;

export type IconName = keyof typeof ICONS;

export function Icon({ name, color, size = 20 }: { name: IconName; color: ColorValue; size?: number }) {
  return <SymbolView name={ICONS[name]} tintColor={color} size={size} />;
}
