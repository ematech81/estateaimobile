import { Image } from 'react-native';

const DARK = require('../../assets/brand/logo.png');
const LIGHT = require('../../assets/brand/logo-white.png');

// The EstateAI wordmark. `onDark` uses the white lettering for dark backgrounds.
export function Logo({ height = 32, onDark = false }: { height?: number; onDark?: boolean }) {
  return (
    <Image
      source={onDark ? LIGHT : DARK}
      style={{ height, width: (height * 775) / 180 }}
      resizeMode="contain"
      accessibilityRole="image"
      accessibilityLabel="EstateAI"
    />
  );
}
