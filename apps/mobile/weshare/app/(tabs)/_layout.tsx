import { Tabs } from 'expo-router';
import { type ComponentProps } from 'react';
import { View, type ColorValue } from 'react-native';

import { NotificationBell } from '@/components/NotificationBell';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

export const unstable_settings = {
  initialRouteName: 'index',
};

/**
 * Tab access control:
 * - index (Find Ride): public — no auth in this layout
 * - post-ride, my-rides, my-bookings, profile: AuthGate on each screen
 */
export default function TabsLayout() {
  const scheme = useColorScheme();
  const c = Colors[scheme];

  return (
    <View style={{ flex: 1 }}>
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.accent,
        tabBarInactiveTintColor: c.subText,
        tabBarStyle: {
          backgroundColor: c.surface,
          borderTopColor: c.hairline,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: 'Find Ride', tabBarIcon: ({ color }) => <TabIcon name="magnifyingglass" color={color} /> }}
      />
      <Tabs.Screen
        name="post-ride"
        options={{ title: 'Post Ride', tabBarIcon: ({ color }) => <TabIcon name="plus.circle" color={color} /> }}
      />
      <Tabs.Screen
        name="my-rides"
        options={{ title: 'My Rides', tabBarIcon: ({ color }) => <TabIcon name="car.fill" color={color} /> }}
      />
      <Tabs.Screen
        name="my-bookings"
        options={{ title: 'Bookings', tabBarIcon: ({ color }) => <TabIcon name="ticket" color={color} /> }}
      />
      <Tabs.Screen
        name="profile"
        options={{ title: 'Profile', tabBarIcon: ({ color }) => <TabIcon name="person" color={color} /> }}
      />
      {/* Hidden screens */}
      <Tabs.Screen name="notifications" options={{ href: null }} />
      {/* <Tabs.Screen name="search-home" options={{ href: null }} /> */}
      <Tabs.Screen name="find-ride" options={{ href: null }} />
      <Tabs.Screen name="explore" options={{ href: null }} />
      <Tabs.Screen name="rides/[id]" options={{ href: null }} />
      <Tabs.Screen name="edit-ride/[id]" options={{ href: null }} />
      <Tabs.Screen name="bookings/confirm" options={{ href: null }} />
      <Tabs.Screen name="bookings/pending" options={{ href: null }} />
      <Tabs.Screen name="driver-verification" options={{ href: null }} />
    </Tabs>
      <NotificationBell />
    </View>
  );
}

function TabIcon({ name, color }: { name: ComponentProps<typeof IconSymbol>['name']; color: ColorValue }) {
  return <IconSymbol name={name} size={22} color={color ?? Colors.accent} />;
}
