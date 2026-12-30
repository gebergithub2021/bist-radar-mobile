import { Stack, useLocalSearchParams } from "expo-router";
import TechnicalDetailScreen from "../../../screens/TechnicalDetailScreen";
import ScreenState from "../../../components/ScreenState";

export default function TechnicalRoute() {
  const { symbol } = useLocalSearchParams<{ symbol: string }>();
  if (typeof symbol !== "string" || !/^[A-Z0-9]{1,12}$/.test(symbol)) {
    return <ScreenState title="Geçersiz hisse kodu" />;
  }
  return <><Stack.Screen options={{ title: symbol + " • Teknik" }} /><TechnicalDetailScreen symbol={symbol} /></>;
}
