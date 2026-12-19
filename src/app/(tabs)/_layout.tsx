import { Text, type ColorValue } from 'react-native';
import { Tabs, useRouter } from 'expo-router';
import { colors } from '@/theme';

// Bottom navigation for the signed-in agent app. Four destinations mirror
// the web sidebar's primary set (Dashboard / Listings / Performance /
// Analytics), with Profile+Settings folded into "Account". "New listing" is
// a raised centre button — on mobile the single most common action deserves
// one thumb-reachable tap, which the web's sidebar CTA can't offer.
function TabIcon({ icon, color }: { icon: string; color: ColorValue }) {
  // `color` from expo-router is a ColorValue that can be null before the tab
  // bar resolves a tint — fall back to the inactive tint in that case.
  const resolved = typeof color === 'string' ? color : colors.textMuted;
  return <Text style={{ fontSize: 20, color: resolved, opacity: resolved === colors.textMuted ? 0.65 : 1 }}>{icon}</Text>;
}

export default function TabsLayout() {
  const router = useRouter();
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerShadowVisible: false,
        headerTintColor: colors.text,
        tabBarActiveTintColor: colors.trustBlue,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          height: 64,
          paddingBottom: 8,
          paddingTop: 6,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Search',
          headerTitle: 'EstateAI',
          tabBarIcon: ({ color }) => <TabIcon icon="🔍" color={color} />,
        }}
      />
      <Tabs.Screen
        name="dashboard"
        options={{ title: 'Dashboard', tabBarIcon: ({ color }) => <TabIcon icon="📊" color={color} /> }}
      />
      <Tabs.Screen
        name="new"
        options={{
          title: '',
          tabBarLabel: () => null,
          tabBarIcon: () => <Text style={{ fontSize: 22, marginTop: -2 }}>➕</Text>,
          tabBarAccessibilityLabel: 'List a new property',
        }}
        listeners={() => ({
          // The centre button opens the listing wizard as a pushed screen
          // rather than a tab of its own, so it never becomes a "current tab".
          tabPress: (e) => {
            e.preventDefault();
            router.push('/listing/new');
          },
        })}
      />
      <Tabs.Screen
        name="performance"
        options={{ title: 'Stats', tabBarIcon: ({ color }) => <TabIcon icon="📈" color={color} /> }}
      />
      <Tabs.Screen
        name="account"
        options={{ title: 'Account', tabBarIcon: ({ color }) => <TabIcon icon="👤" color={color} /> }}
      />
    </Tabs>
  );
}
