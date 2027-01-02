import { useLanguage } from "../../../i18n/LanguageProvider";
import { Stack, useLocalSearchParams } from "expo-router";
import FundamentalDetailScreen from "../../../screens/FundamentalDetailScreen";
import ScreenState from "../../../components/ScreenState";

export default function FundamentalRoute() {
  const { t } = useLanguage();
  const { symbol } = useLocalSearchParams<{ symbol: string }>();
  if (typeof symbol !== "string" || !/^[A-Z0-9]{1,12}$/.test(symbol)) {
    return <ScreenState title={t("Geçersiz hisse kodu")} />;
  }
  return <><Stack.Screen options={{ title: symbol + t(" • Temel") }} /><FundamentalDetailScreen symbol={symbol} /></>;
}
