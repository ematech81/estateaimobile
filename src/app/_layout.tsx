import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { ToastProvider } from '@/components/Toast';
import { ListingGateProvider } from '@/context/ListingGateContext';
import { hasSeenWelcome, markWelcomeSeen } from '@/lib/welcome';
import { colors } from '@/theme';

// Sends a first-time visitor who is not signed in to the welcome screen, once.
// Until that is decided a plain cover hides the app, so the homepage never
// flashes before the welcome screen. Deep links (a shared property, for
// example) are left alone: only the normal start on the tabs is redirected.
function WelcomeGate() {
  const router = useRouter();
  const segments = useSegments();
  const { isBootstrapping, isAuthenticated } = useAuth();
  const [seen, setSeen] = useState<boolean | null>(null);
  const [decided, setDecided] = useState(false);

  useEffect(() => {
    hasSeenWelcome().then(setSeen);
  }, []);

  // Safety net: never keep the cover up for more than a few seconds.
  useEffect(() => {
    const timer = setTimeout(() => setDecided(true), 4000);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (decided || isBootstrapping || seen === null) return;
    if (isAuthenticated) {
      // Someone already signed in never needs the welcome screen.
      if (!seen) markWelcomeSeen();
      setDecided(true);
      return;
    }
    if (seen) {
      setDecided(true);
      return;
    }
    // Only the normal start (the tabs) is redirected; deep links are left alone.
    const first = segments[0] as string | undefined;
    // The router has not reported where the app opened yet: wait for it.
    if (first === undefined) return;
    // '/welcome' is added to the typed routes the next time the dev server runs.
    if (first === '(tabs)') router.replace('/welcome' as never);
    setDecided(true);
  }, [decided, isBootstrapping, isAuthenticated, seen, segments, router]);

  if (decided) return null;
  return <View style={styles.cover} pointerEvents="auto" />;
}

const styles = StyleSheet.create({
  cover: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.surface },
});

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <ToastProvider>
          <ListingGateProvider>
          <StatusBar style="dark" />
          <Stack
            screenOptions={{
              headerStyle: { backgroundColor: colors.surface },
              headerShadowVisible: false,
              headerTintColor: colors.text,
              headerTitleStyle: { fontWeight: '700' },
              contentStyle: { backgroundColor: colors.surface },
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="(auth)" options={{ headerShown: false }} />
            <Stack.Screen name="welcome" options={{ headerShown: false, gestureEnabled: false }} />
            <Stack.Screen name="property/[id]" options={{ title: 'Property' }} />
            <Stack.Screen name="featured" options={{ title: 'Featured properties' }} />
            <Stack.Screen name="listing/new" options={{ title: 'New Listing' }} />
            <Stack.Screen name="listing/edit/[id]" options={{ title: 'Edit Listing' }} />
            <Stack.Screen name="agent/saved-searches" options={{ title: 'Saved searches' }} />
            <Stack.Screen name="agent/profile" options={{ title: 'Profile' }} />
            <Stack.Screen name="agent/settings" options={{ title: 'Settings' }} />
            <Stack.Screen name="agent/upgrade" options={{ title: 'Upgrade' }} />
            <Stack.Screen name="agent/analytics" options={{ title: 'Analytics' }} />
          </Stack>
          <WelcomeGate />
          </ListingGateProvider>
        </ToastProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
