import React, { useState } from "react";
import {
  View, Text, TextInput, StyleSheet, KeyboardAvoidingView, Platform,
  Pressable, ScrollView,
} from "react-native";
import { useRouter, Link } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, spacing, font, radius } from "@/src/theme";
import { PrimaryButton, Field, inputStyle } from "@/src/components";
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
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Text style={styles.brand}>Nexora</Text>
          <Text style={styles.tag}>Where Student Innovation Meets Opportunity</Text>
          <Text style={styles.h1}>Welcome back</Text>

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

          <PrimaryButton testID="login-submit-button" label="Sign in" onPress={submit} loading={busy} />

          <View style={styles.divider}>
            <View style={styles.line} />
            <Text style={styles.dividerText}>or</Text>
            <View style={styles.line} />
          </View>

          <PrimaryButton testID="login-google-button" label="Continue with Google" onPress={google} variant="outline" />

          <View style={styles.footer}>
            <Text style={styles.footerText}>New to Nexora? </Text>
            <Link href="/register" testID="login-register-link">
              <Text style={styles.link}>Create an account</Text>
            </Link>
          </View>

          <Pressable onPress={() => { setEmail("admin@nexora.app"); setPwd("Admin@12345"); }} testID="login-admin-prefill">
            <Text style={styles.hint}>Demo admin: admin@nexora.app / Admin@12345 (tap to prefill)</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  scroll: { padding: spacing.xl, paddingTop: spacing.xxxl },
  brand: { fontSize: 38, color: colors.brand, fontWeight: "500", letterSpacing: -1 },
  tag: { color: colors.muted, marginTop: 4, marginBottom: spacing.xxl, fontSize: font.sizes.base },
  h1: { fontSize: font.sizes.xxl, fontWeight: "500", color: colors.onSurface, marginBottom: spacing.xl },
  err: { color: colors.error, marginBottom: spacing.md, fontSize: font.sizes.base },
  divider: { flexDirection: "row", alignItems: "center", marginVertical: spacing.xl },
  line: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerText: { marginHorizontal: spacing.md, color: colors.muted, fontSize: font.sizes.sm },
  footer: { flexDirection: "row", justifyContent: "center", marginTop: spacing.xl },
  footerText: { color: colors.onSurfaceTertiary, fontSize: font.sizes.base },
  link: { color: colors.brandPrimary, fontWeight: "500", fontSize: font.sizes.base },
  hint: { color: colors.muted, fontSize: font.sizes.sm, textAlign: "center", marginTop: spacing.lg },
});
