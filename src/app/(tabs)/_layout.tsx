import { Tabs } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { newsEnabled } from "../../config/features";
import { colors } from "../../theme/tokens";

export default function TabLayout() {
  return (
    <Tabs screenOptions={{
      headerStyle: { backgroundColor: colors.background },
      headerTintColor: colors.text,
      headerTitleStyle: { fontWeight: "700" },
      tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
      tabBarActiveTintColor: colors.primary,
      tabBarInactiveTintColor: colors.subtle,
      tabBarLabelStyle: { fontSize: 11 },
      sceneStyle: { backgroundColor: colors.background },
    }}>
      <Tabs.Screen name="index" options={{ title: "Ana Sayfa", headerTitle: "BistRadarAI", tabBarIcon: ({ focused, size }) => <Ionicons name="home-outline" color={focused ? colors.primary : colors.subtle} size={size} /> }} />
      <Tabs.Screen name="radar" options={{ title: "Radar", tabBarIcon: ({ focused, size }) => <Ionicons name="analytics-outline" color={focused ? colors.primary : colors.subtle} size={size} /> }} />
      <Tabs.Screen name="strategies" options={{ title: "Stratejiler", tabBarIcon: ({ focused, size }) => <Ionicons name="options-outline" color={focused ? colors.primary : colors.subtle} size={size} /> }} />
      <Tabs.Screen name="news" options={{ title: "Haberler", href: newsEnabled ? undefined : null, tabBarIcon: ({ focused, size }) => <Ionicons name="newspaper-outline" color={focused ? colors.primary : colors.subtle} size={size} /> }} />
      <Tabs.Screen name="settings" options={{ title: "Ayarlar", tabBarIcon: ({ focused, size }) => <Ionicons name="settings-outline" color={focused ? colors.primary : colors.subtle} size={size} /> }} />
    </Tabs>
  );
}
