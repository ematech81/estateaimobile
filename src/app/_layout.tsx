import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '@/context/AuthContext';
import { ToastProvider } from '@/components/Toast';
import { colors } from '@/theme';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <ToastProvider>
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
        </ToastProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
