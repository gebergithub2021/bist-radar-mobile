import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { colors } from "../theme/tokens";

export default function RootLayout() {
  return (
    <>
      <StatusBar style="light" />
      <Stack screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        headerTitleStyle: { fontWeight: "700" },
        contentStyle: { backgroundColor: colors.background },
      }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="stocks/[symbol]/technical" options={{ title: "Teknik analiz" }} />
        <Stack.Screen name="stocks/[symbol]/fundamental" options={{ title: "Temel analiz" }} />
      </Stack>
    </>
  );
}
