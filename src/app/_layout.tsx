import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { LanguageProvider, useLanguage } from "../i18n/LanguageProvider";
import { colors } from "../theme/tokens";

function AppNavigator() {
  const { acknowledged, t } = useLanguage();
  return <>
      <StatusBar style="light" />
      <Stack screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        headerTitleStyle: { fontWeight: "700" },
        contentStyle: { backgroundColor: colors.background },
      }}>
        <Stack.Protected guard={!acknowledged} redirectTo="(tabs)">
          <Stack.Screen name="disclaimer" options={{ headerShown: false, gestureEnabled: false }} />
        </Stack.Protected>
        <Stack.Protected guard={acknowledged} redirectTo="disclaimer">
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="stocks/[symbol]/technical" options={{ title: t("Teknik analiz") }} />
          <Stack.Screen name="stocks/[symbol]/fundamental" options={{ title: t("Temel analiz") }} />
          <Stack.Screen name="about" options={{ title: t("Hakkında") }} />
        </Stack.Protected>
      </Stack>
  </>;
}
export default function RootLayout() {
  return <LanguageProvider><AppNavigator /></LanguageProvider>;
}
