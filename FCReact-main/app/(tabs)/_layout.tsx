import FontAwesome from '@expo/vector-icons/FontAwesome';
import { Tabs } from 'expo-router';
import React from 'react';

import { useClientOnlyValue } from '@/components/useClientOnlyValue';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { useAuth } from '@/context/AuthContext';

// You can explore the built-in icon families and icons on the web at https://icons.expo.fyi/
function TabBarIcon(props: {
  name: React.ComponentProps<typeof FontAwesome>['name'];
  color: string;
}) {
  return <FontAwesome size={28} style={{ marginBottom: -3 }} {...props} />;
}

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const { user, role } = useAuth();
  const isAdmin = role === 'admin';
  const isLoggedIn = !!user;

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors[colorScheme ?? 'light'].tint,
        // Disable the static render of the header on web
        // to prevent a hydration error in React Navigation v6.
        headerShown: useClientOnlyValue(false, true),
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color }) => <TabBarIcon name="home" color={color} />,
        }}
      />
      <Tabs.Screen
        name="verify"
        options={{
          title: 'Submit Query',
          tabBarIcon: ({ color }) => <TabBarIcon name="search" color={color} />,
          // Hide from admin since they use Check Queries and Upload News
          href: isLoggedIn && isAdmin ? null : undefined,
        }}
      />
      <Tabs.Screen
        name="upload-news"
        options={{
          title: 'Upload News',
          tabBarIcon: ({ color }) => <TabBarIcon name="newspaper-o" color={color} />,
          // Only show to admin
          href: isLoggedIn && isAdmin ? undefined : null,
        }}
      />
      <Tabs.Screen
        name="check"
        options={{
          title: 'Check Queries',
          tabBarIcon: ({ color }) => <TabBarIcon name="check-circle" color={color} />,
          href: isLoggedIn && isAdmin ? undefined : null,
        }}
      />
      <Tabs.Screen
        name="queries"
        options={{
          title: 'My Queries',
          tabBarIcon: ({ color }) => <TabBarIcon name="list-alt" color={color} />,
          // Hide from admin
          href: isLoggedIn && isAdmin ? null : undefined,
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: 'My Account',
          tabBarIcon: ({ color }) => <TabBarIcon name="user" color={color} />,
        }}
      />
      <Tabs.Screen
        name="scan"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="two"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="news-detail"
        options={{
          href: null,
        }}
      />
    </Tabs>
  );
}
