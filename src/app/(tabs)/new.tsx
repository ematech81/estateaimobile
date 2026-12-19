import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { View } from 'react-native';

// Placeholder screen for the raised centre tab button. `(tabs)/_layout.tsx`
// redirects taps on it to the pushed listing wizard, so this should never
// render for long — but expo-router needs a real file for the tab to exist.
export default function NewListingTab() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/listing/new');
  }, [router]);

  return <View />;
}
