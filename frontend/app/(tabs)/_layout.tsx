import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Platform, View } from "react-native";
import { BlurView } from "expo-blur";
import { colors } from "@/src/theme";

function TabBarBackground() {
  if (Platform.OS === "ios") {
    return <BlurView tint="dark" intensity={50} style={{ flex: 1 }} />;
  }
  return <View style={{ flex: 1, backgroundColor: colors.surfaceAlt }} />;
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: colors.muted,
        tabBarBackground: () => <TabBarBackground />,
        tabBarStyle: {
          backgroundColor: Platform.OS === "ios" ? "transparent" : colors.surfaceAlt,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: 84,
          paddingTop: 8,
          paddingBottom: 24,
          position: "absolute",
        },
        tabBarLabelStyle: { fontSize: 10, fontWeight: "700", letterSpacing: 0.8 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "DISCOVER",
          tabBarIcon: ({ color, size }) => <Ionicons name="planet-outline" color={color} size={size} />,
          tabBarTestID: "tab-discover",
        }}
      />
      <Tabs.Screen
        name="search"
        options={{
          title: "SEARCH",
          tabBarIcon: ({ color, size }) => <Ionicons name="search-outline" color={color} size={size} />,
          tabBarTestID: "tab-search",
        }}
      />
      <Tabs.Screen
        name="create"
        options={{
          title: "CREATE",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="add-circle" color={color} size={size + 6} />
          ),
          tabBarTestID: "tab-create",
        }}
      />
      <Tabs.Screen
        name="inbox"
        options={{
          title: "INBOX",
          tabBarIcon: ({ color, size }) => <Ionicons name="chatbubbles-outline" color={color} size={size} />,
          tabBarTestID: "tab-inbox",
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "ME",
          tabBarIcon: ({ color, size }) => <Ionicons name="person-outline" color={color} size={size} />,
          tabBarTestID: "tab-profile",
        }}
      />
    </Tabs>
  );
}
