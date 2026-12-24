import { StyleSheet, View, type ColorValue } from 'react-native';
import { useListingGate } from '@/context/ListingGateContext';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '@/components/Icon';
import { Logo } from '@/components/Logo';
import { colors, radius } from '@/theme';

// Bottom navigation for the signed-in agent app. Four destinations mirror
// the web sidebar's primary set (Dashboard / Listings / Performance /
// Analytics), with Profile+Settings folded into "Account". "Listing" is a
// centre button: the most common action is one thumb-reachable tap away.
function TabIcon({ name, color, focused }: { name: IconName; color: ColorValue; focused: boolean }) {
  // The filled pill behind the icon marks the active tab.
  return (
    <View style={[styles.iconPill, focused && styles.iconPillActive]}>
      <Icon name={name} color={color} size={22} />
    </View>
  );
}

export default function TabsLayout() {
  const { startListing } = useListingGate();
  // The phone's own navigation buttons sit under the app, so the bar must
  // grow by the bottom inset or they are drawn on top of it.
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerShadowVisible: false,
        headerTintColor: colors.text,
        tabBarActiveTintColor: colors.emeraldDark,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          height: 68 + bottom,
          paddingBottom: 8 + bottom,
          paddingTop: 6,
        },
        tabBarIconStyle: { width: 56, height: 30 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Search',
          headerTitle: () => <Logo height={30} />,
          tabBarIcon: (props) => <TabIcon name="search" {...props} />,
        }}
      />
      <Tabs.Screen
        name="dashboard"
        options={{ title: 'Dashboard', tabBarIcon: (props) => <TabIcon name="dashboard" {...props} /> }}
      />
      <Tabs.Screen
        name="new"
        options={{
          title: 'Listing',
          tabBarIcon: () => (
            <View style={styles.addButton}>
              <Icon name="add" color={colors.white} size={24} />
            </View>
          ),
          tabBarAccessibilityLabel: 'List a new property',
        }}
        listeners={() => ({
          // The centre button opens the listing wizard as a pushed screen
          // rather than a tab of its own, so it never becomes a "current tab".
          tabPress: (e) => {
            e.preventDefault();
            void startListing();
          },
        })}
      />
      <Tabs.Screen
        name="performance"
        options={{ title: 'Stats', tabBarIcon: (props) => <TabIcon name="stats" {...props} /> }}
      />
      <Tabs.Screen
        name="account"
        options={{ title: 'Account', tabBarIcon: (props) => <TabIcon name="account" {...props} /> }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  iconPill: { width: 56, height: 30, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  iconPillActive: { backgroundColor: '#d1f4e4' },
  addButton: {
    width: 44,
    height: 30,
    borderRadius: radius.pill,
    backgroundColor: colors.emeraldDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
