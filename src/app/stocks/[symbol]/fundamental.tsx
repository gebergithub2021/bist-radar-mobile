import { Stack, useLocalSearchParams } from "expo-router";
import FundamentalDetailScreen from "../../../screens/FundamentalDetailScreen";
import ScreenState from "../../../components/ScreenState";

export default function FundamentalRoute() {
  const { symbol } = useLocalSearchParams<{ symbol: string }>();
  if (typeof symbol !== "string" || !/^[A-Z0-9]{1,12}$/.test(symbol)) {
    return <ScreenState title="Geçersiz hisse kodu" />;
  }
  return <><Stack.Screen options={{ title: symbol + " • Temel" }} /><FundamentalDetailScreen symbol={symbol} /></>;
}
