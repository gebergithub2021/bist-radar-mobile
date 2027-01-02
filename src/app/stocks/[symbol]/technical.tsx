import { useLanguage } from "../../../i18n/LanguageProvider";
import { Stack, useLocalSearchParams } from "expo-router";
import TechnicalDetailScreen from "../../../screens/TechnicalDetailScreen";
import ScreenState from "../../../components/ScreenState";

export default function TechnicalRoute() {
  const { t } = useLanguage();
  const { symbol } = useLocalSearchParams<{ symbol: string }>();
  if (typeof symbol !== "string" || !/^[A-Z0-9]{1,12}$/.test(symbol)) {
    return <ScreenState title={t("Geçersiz hisse kodu")} />;
  }
  return <><Stack.Screen options={{ title: symbol + t(" • Teknik") }} /><TechnicalDetailScreen symbol={symbol} /></>;
}
