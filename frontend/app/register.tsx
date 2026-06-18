import React, { useState } from "react";
import {
  View, Text, TextInput, StyleSheet, KeyboardAvoidingView, Platform, ScrollView,
} from "react-native";
import { useRouter, Link } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, spacing, font, radius } from "@/src/theme";
import { PrimaryButton, Field, inputStyle, GridBackdrop } from "@/src/components";
import { useAuth } from "@/src/auth";

export default function Register() {
  const router = useRouter();
  const { register } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pwd, setPwd] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setErr("");
    if (pwd.length < 6) { setErr("Password must be at least 6 chars"); return; }
    setBusy(true);
    try {
      await register(email.trim(), pwd, name.trim());
      router.replace("/(tabs)");
    } catch (e: any) {
      setErr(e.message || "Could not register");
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
          <View style={styles.card}>
            <Text style={styles.h1}>Create your account</Text>
            <Text style={styles.sub}>Join builders, buyers and investors on Nexora.</Text>

            <Field label="Full name">
              <TextInput testID="register-name-input" value={name} onChangeText={setName} placeholder="Ada Lovelace" placeholderTextColor={colors.muted} style={inputStyle} />
            </Field>
            <Field label="Email">
              <TextInput testID="register-email-input" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="you@college.edu" placeholderTextColor={colors.muted} style={inputStyle} />
            </Field>
            <Field label="Password">
              <TextInput testID="register-password-input" value={pwd} onChangeText={setPwd} secureTextEntry placeholder="At least 6 characters" placeholderTextColor={colors.muted} style={inputStyle} />
            </Field>

            {err ? <Text style={styles.err}>{err}</Text> : null}

            <PrimaryButton testID="register-submit-button" label="Create account" onPress={submit} loading={busy} glowing />
            <View style={styles.footer}>
              <Text style={styles.footerText}>Already have an account? </Text>
              <Link href="/login" testID="register-login-link"><Text style={styles.link}>Sign in →</Text></Link>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  scroll: { padding: spacing.xl, paddingTop: spacing.xxxl },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: spacing.xl },
  brandDot: {
    width: 12, height: 12, borderRadius: 6, backgroundColor: colors.brand,
    shadowColor: colors.brand, shadowOpacity: 1, shadowRadius: 10,
  },
  brand: { fontSize: 22, color: colors.onSurface, fontWeight: "700", letterSpacing: 4 },
  card: {
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
  },
  h1: { fontSize: font.sizes.xxl, fontWeight: "700", color: colors.onSurface, letterSpacing: -0.4 },
  sub: { color: colors.onSurfaceTertiary, marginBottom: spacing.xl, fontSize: font.sizes.base, marginTop: 4 },
  err: { color: colors.error, marginBottom: spacing.md },
  footer: { flexDirection: "row", justifyContent: "center", marginTop: spacing.xl },
  footerText: { color: colors.onSurfaceTertiary, fontSize: font.sizes.base },
  link: { color: colors.brand, fontWeight: "700", fontSize: font.sizes.base },
});
