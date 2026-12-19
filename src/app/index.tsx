import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { colors } from '@/theme';

// Entry gate: wait for the keystore read in AuthContext, then decide where to
// send the user. Rendered as the initial route so no screen flashes the
// logged-out UI first.
export default function Index() {
  const router = useRouter();
  const { isBootstrapping, isAuthenticated } = useAuth();

  useEffect(() => {
    if (isBootstrapping) return;
    router.replace(isAuthenticated ? '/(tabs)' : '/(auth)/login');
  }, [isBootstrapping, isAuthenticated, router]);

  return (
    <View style={styles.container}>
      <ActivityIndicator color={colors.trustBlue} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
});
