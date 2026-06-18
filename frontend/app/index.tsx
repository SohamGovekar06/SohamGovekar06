import { useEffect } from "react";
import { View, ActivityIndicator, StyleSheet, Text } from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "@/src/auth";
import { colors, spacing, font } from "@/src/theme";

export default function Index() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      router.replace(user ? "/(tabs)" : "/login");
    }
  }, [loading, user, router]);

  return (
    <View style={styles.container} testID="splash-screen">
      <Text style={styles.brand}>Nexora</Text>
      <Text style={styles.tag}>Where Student Innovation Meets Opportunity</Text>
      <ActivityIndicator color={colors.brandSecondary} style={{ marginTop: spacing.xl }} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.brand,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.xl,
  },
  brand: {
    fontSize: 44,
    color: colors.onBrandPrimary,
    fontWeight: "500",
    letterSpacing: -1,
  },
  tag: {
    fontSize: font.sizes.base,
    color: colors.brandSecondary,
    marginTop: spacing.sm,
    textAlign: "center",
  },
});
