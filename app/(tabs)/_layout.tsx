import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, Tabs } from 'expo-router';
import { Image, StyleSheet } from 'react-native';
import type { ImageSourcePropType } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { enableScreens } from 'react-native-screens';

import { Colors, Radius, backgroundGradient } from '../../src/constants/colors';
import { TAB_BAR_BOTTOM_OFFSET, TAB_BAR_HEIGHT } from '../../src/constants/tabBar';
import { useSession } from '../../src/features/auth';

// On web react-native-screens is off by default, so the tab navigator keeps every visited
// tab stacked in the same absolute-fill area and relies on each scene being opaque to hide
// the ones underneath. Our scenes are transparent (the gradient shows through), so inactive
// tabs must be genuinely hidden (display: none), which only happens with screens enabled.
enableScreens(true);

const tabIcons = {
  home: require('../../assets/home.png') as ImageSourcePropType,
  marketplace: require('../../assets/market-icon.png') as ImageSourcePropType,
  community: require('../../assets/calendar.png') as ImageSourcePropType,
  chat: require('../../assets/message-circle.png') as ImageSourcePropType,
  profile: require('../../assets/user.png') as ImageSourcePropType,
};

function renderTabIcon(source: ImageSourcePropType, focused: boolean) {
  return (
    <Image
      source={source}
      style={[styles.tabIcon, { tintColor: focused ? Colors.primary : Colors.textDim }]}
    />
  );
}

export default function TabsLayout() {
  const { session } = useSession();
  const insets = useSafeAreaInsets();

  if (!session) {
    return <Redirect href="/(auth)/login" />;
  }

  // Scenes are transparent so the gradient behind the navigator shows through.
  return (
    <LinearGradient colors={backgroundGradient} style={styles.gradient}>
      <Tabs
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: 'transparent' },
          tabBarShowLabel: false,
          tabBarActiveTintColor: Colors.primary,
          tabBarInactiveTintColor: Colors.textDim,
          tabBarStyle: {
            backgroundColor: Colors.glass,
            borderColor: Colors.border,
            borderRadius: Radius.full,
            borderTopWidth: StyleSheet.hairlineWidth,
            bottom: insets.bottom + TAB_BAR_BOTTOM_OFFSET,
            elevation: 8,
            height: TAB_BAR_HEIGHT,
            left: 16,
            paddingBottom: 6,
            paddingTop: 6,
            position: 'absolute',
            right: 16,
            shadowColor: Colors.background,
            shadowOffset: { height: 4, width: 0 },
            shadowOpacity: 0.25,
            shadowRadius: 12,
          },
        }}
      >
        <Tabs.Screen
          name="home"
          options={{
            title: 'Home',
            // tabBarShowLabel is off, so without this the tab has no accessible name.
            tabBarAccessibilityLabel: 'Home',
            tabBarIcon: ({ focused }) => renderTabIcon(tabIcons.home, focused),
          }}
        />
        <Tabs.Screen
          name="index"
          options={{
            title: 'Marketplace',
            tabBarAccessibilityLabel: 'Marketplace',
            tabBarIcon: ({ focused }) => renderTabIcon(tabIcons.marketplace, focused),
          }}
        />
        <Tabs.Screen
          name="community"
          options={{
            title: 'Community',
            tabBarAccessibilityLabel: 'Community',
            tabBarIcon: ({ focused }) => renderTabIcon(tabIcons.community, focused),
          }}
        />
        <Tabs.Screen
          name="chat"
          options={{
            title: 'Chat',
            tabBarAccessibilityLabel: 'Chat',
            tabBarIcon: ({ focused }) => renderTabIcon(tabIcons.chat, focused),
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            title: 'Profile',
            tabBarAccessibilityLabel: 'Profile',
            tabBarIcon: ({ focused }) => renderTabIcon(tabIcons.profile, focused),
          }}
        />
      </Tabs>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  tabIcon: {
    height: 22,
    width: 22,
  },
});
