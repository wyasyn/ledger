import "react-native-gesture-handler";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { StyleSheet } from "react-native";
import { DbProvider } from "../src/lib/db-provider";

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <DbProvider>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: "#0f172a" },
            headerTintColor: "#f8fafc",
            headerTitleStyle: { fontWeight: "600" },
            contentStyle: { backgroundColor: "#020617" },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen
            name="transaction/new"
            options={{ title: "New entry", presentation: "modal" }}
          />
          <Stack.Screen name="transaction/[id]" options={{ title: "Entry" }} />
          <Stack.Screen
            name="account/new"
            options={{ title: "New account", presentation: "modal" }}
          />
          <Stack.Screen name="transfer" options={{ title: "Transfer" }} />
        </Stack>
      </DbProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
