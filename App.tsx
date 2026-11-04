import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { RootStackParamList } from "./src/navigation/types";
import RadarScreen from "./src/screens/RadarScreen";
import TechnicalDetailScreen from "./src/screens/TechnicalDetailScreen";
import FundamentalDetailScreen from "./src/screens/FundamentalDetailScreen";
import StrategyBuilderScreen from "./src/screens/StrategyBuilderScreen";

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Radar"
        screenOptions={{
          headerStyle: {
            backgroundColor: "#0B1020",
          },
          headerTintColor: "#FFFFFF",
          headerTitleStyle: {
            fontWeight: "700",
          },
          contentStyle: {
            backgroundColor: "#0B1020",
          },
        }}
      >
        <Stack.Screen
          name="Radar"
          component={RadarScreen}
          options={{
            headerShown: false,
          }}
        />

        <Stack.Screen
          name="TechnicalDetail"
          component={TechnicalDetailScreen}
          options={({ route }) => ({
          title: `${route.params.symbol} • Teknik`,
        })}
      />

      <Stack.Screen
        name="FundamentalDetail"
        component={FundamentalDetailScreen}
        options={({ route }) => ({
        title: `${route.params.symbol} • Temel`,
      })}
      />
      
      <Stack.Screen
        name="StrategyBuilder"
        component={StrategyBuilderScreen}
        options={{
        title: "Strateji Oluşturucu",
      }}
      />
      </Stack.Navigator>
    </NavigationContainer>
  );
}