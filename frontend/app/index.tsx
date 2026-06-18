import { useEffect } from "react";
import { View, StyleSheet, Text, Animated, Easing } from "react-native";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { useAuth } from "@/src/auth";
import { colors, spacing, font } from "@/src/theme";

export default function Index() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const opacity = new Animated.Value(0);
  const pulse = new Animated.Value(0);

  useEffect(() => {
    Animated.timing(opacity, { toValue: 1, duration: 600, useNativeDriver: true }).start();
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 1200, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 1200, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    ).start();
  }, []);

  useEffect(() => {
    if (!loading) {
      router.replace(user ? "/(tabs)" : "/login");
    }
  }, [loading, user, router]);

  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.4] });
  const ringOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0] });

  return (
    <View style={styles.container} testID="splash-screen">
      <LinearGradient
        colors={["rgba(34,224,140,0.18)", "transparent"]}
        style={StyleSheet.absoluteFillObject}
      />
      <View style={styles.center}>
        <View style={styles.logoStack}>
          <Animated.View style={[styles.ring, { opacity: ringOpacity, transform: [{ scale }] }]} />
          <View style={styles.logoDot} />
        </View>
        <Animated.Text style={[styles.brand, { opacity }]}>NEXORA</Animated.Text>
        <Animated.Text style={[styles.tag, { opacity }]}>
          WHERE STUDENT INNOVATION MEETS OPPORTUNITY
        </Animated.Text>
      </View>
      <Text style={styles.footer}>v0.1 · INDIA</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center", padding: spacing.xl },
  center: { alignItems: "center", gap: spacing.md },
  logoStack: { width: 80, height: 80, alignItems: "center", justifyContent: "center", marginBottom: spacing.md },
  ring: {
    position: "absolute",
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 1.5,
    borderColor: colors.brand,
  },
  logoDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.brand,
    shadowColor: colors.brand,
    shadowOpacity: 1,
    shadowRadius: 18,
  },
  brand: { color: colors.onSurface, fontSize: 42, fontWeight: "700", letterSpacing: 6 },
  tag: { color: colors.onSurfaceTertiary, fontSize: 10, letterSpacing: 2.5, fontWeight: "600", marginTop: spacing.xs },
  footer: { position: "absolute", bottom: spacing.xl, color: colors.muted, fontSize: 10, letterSpacing: 2 },
});
