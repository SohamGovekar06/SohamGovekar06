import React, { useState } from "react";
import {
  View, Text, TextInput, StyleSheet, KeyboardAvoidingView, Platform, Pressable, ScrollView,
} from "react-native";
import { useRouter, Link } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing, font, radius } from "@/src/theme";
import { PrimaryButton, Field, inputStyle, GridBackdrop } from "@/src/components";
import { useAuth } from "@/src/auth";

export default function Login() {
  const router = useRouter();
  const { login, loginGoogle } = useAuth();
  const [email, setEmail] = useState("");
  const [pwd, setPwd] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setErr("");
    setBusy(true);
    try {
      await login(email.trim(), pwd);
      router.replace("/(tabs)");
    } catch (e: any) {
      setErr(e.message || "Login failed");
    } finally {
      setBusy(false);
    }
  };

  const google = async () => {
    setErr("");
    setBusy(true);
    try {
      await loginGoogle();
      router.replace("/(tabs)");
    } catch (e: any) {
      setErr(e.message || "Google sign-in failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <GridBackdrop />
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.brandRow}>
            <View style={styles.brandDot} />
            <Text style={styles.brand}>NEXORA</Text>
          </View>
          <Text style={styles.tag}>Where Student Innovation Meets Opportunity</Text>

          <View style={styles.card}>
            <Text style={styles.h1}>Sign in</Text>
            <Text style={styles.sub}>One account for buying, subscribing, listing & pledging.</Text>

            <Field label="Email">
              <TextInput
                testID="login-email-input"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                placeholder="you@college.edu"
                placeholderTextColor={colors.muted}
                style={inputStyle}
              />
            </Field>
            <Field label="Password">
              <TextInput
                testID="login-password-input"
                value={pwd}
                onChangeText={setPwd}
                secureTextEntry
                placeholder="••••••••"
                placeholderTextColor={colors.muted}
                style={inputStyle}
              />
            </Field>

            {err ? <Text style={styles.err}>{err}</Text> : null}

            <PrimaryButton testID="login-submit-button" label="Sign in" onPress={submit} loading={busy} glowing />

            <View style={styles.divider}>
              <View style={styles.line} />
              <Text style={styles.dividerText}>OR</Text>
              <View style={styles.line} />
            </View>

            <PrimaryButton testID="login-google-button" label="Continue with Google" onPress={google} variant="outline" />
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>New to Nexora? </Text>
            <Link href="/register" testID="login-register-link">
              <Text style={styles.link}>Create an account →</Text>
            </Link>
          </View>

          <Pressable
            onPress={() => { setEmail("admin@nexora.app"); setPwd("Admin@12345"); }}
            testID="login-admin-prefill"
            style={styles.demoBtn}
          >
            <Ionicons name="flash-outline" size={14} color={colors.brand} />
            <Text style={styles.hint}>Tap to prefill demo admin</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  scroll: { padding: spacing.xl, paddingTop: spacing.xxxl },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  brandDot: {
    width: 12, height: 12, borderRadius: 6, backgroundColor: colors.brand,
    shadowColor: colors.brand, shadowOpacity: 1, shadowRadius: 10,
  },
  brand: { fontSize: 22, color: colors.onSurface, fontWeight: "700", letterSpacing: 4 },
  tag: { color: colors.onSurfaceTertiary, marginTop: 4, marginBottom: spacing.xxl, fontSize: font.sizes.base, letterSpacing: 0.4 },
  card: {
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
  },
  h1: { fontSize: font.sizes.xxl, fontWeight: "700", color: colors.onSurface, letterSpacing: -0.4 },
  sub: { color: colors.onSurfaceTertiary, marginTop: 4, marginBottom: spacing.xl, fontSize: font.sizes.base },
  err: { color: colors.error, marginBottom: spacing.md, fontSize: font.sizes.base },
  divider: { flexDirection: "row", alignItems: "center", marginVertical: spacing.xl },
  line: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerText: { marginHorizontal: spacing.md, color: colors.muted, fontSize: 10, letterSpacing: 2 },
  footer: { flexDirection: "row", justifyContent: "center", marginTop: spacing.xl },
  footerText: { color: colors.onSurfaceTertiary, fontSize: font.sizes.base },
  link: { color: colors.brand, fontWeight: "700", fontSize: font.sizes.base },
  demoBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6,
    marginTop: spacing.lg, paddingVertical: spacing.sm,
  },
  hint: { color: colors.brand, fontSize: font.sizes.sm, letterSpacing: 0.4 },
});
