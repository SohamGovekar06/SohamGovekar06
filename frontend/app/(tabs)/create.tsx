import React, { useState } from "react";
import {
  View, Text, TextInput, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, Switch, Pressable,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { colors, spacing, font, radius, CATEGORIES, STAGES } from "@/src/theme";
import { PrimaryButton, Field, inputStyle, Chip, EmptyState } from "@/src/components";
import { api } from "@/src/api";
import { useAuth } from "@/src/auth";

export default function Create() {
  const router = useRouter();
  const { user } = useAuth();
  const [title, setTitle] = useState("");
  const [tagline, setTagline] = useState("");
  const [desc, setDesc] = useState("");
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [stage, setStage] = useState<string>(STAGES[0]);
  const [tech, setTech] = useState("");
  const [cover, setCover] = useState("");
  const [video, setVideo] = useState("");
  const [buy, setBuy] = useState(false);
  const [buyPrice, setBuyPrice] = useState("");
  const [filesAccess, setFilesAccess] = useState("");
  const [sub, setSub] = useState(false);
  const [subPrice, setSubPrice] = useState("");
  const [subPerks, setSubPerks] = useState("");
  const [invest, setInvest] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  if (!user) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <EmptyState title="Sign in to create a listing" />
          <Pressable onPress={() => router.push("/login")}><Text style={styles.link}>Go to sign in →</Text></Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const submit = async () => {
    setErr("");
    if (!title || !tagline || !desc) { setErr("Title, tagline & description are required"); return; }
    setBusy(true);
    try {
      const res = await api<any>("/listings", {
        method: "POST",
        body: {
          title, tagline, description: desc, category, stage,
          tech_stack: tech.split(",").map((t) => t.trim()).filter(Boolean),
          cover_image: cover || null,
          demo_video: video || null,
          team: [],
          buy_enabled: buy, buy_price: buy ? Number(buyPrice) || 0 : null,
          subscribe_enabled: sub, subscribe_price: sub ? Number(subPrice) || 0 : null,
          subscribe_perks: sub ? subPerks : null,
          invest_enabled: invest,
          files_access: buy ? filesAccess : null,
        },
      });
      router.replace(`/listing/${res.listing_id}`);
    } catch (e: any) {
      setErr(e.message || "Failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 160 }} keyboardShouldPersistTaps="handled">
          <Text style={styles.kicker}>NEW PROJECT</Text>
          <Text style={styles.title}>List a project</Text>
          <Text style={styles.sub}>Tell backers what you're building.</Text>

          <View style={styles.card}>
            <Field label="Title">
              <TextInput testID="create-title" value={title} onChangeText={setTitle} style={inputStyle} placeholder="AutoCart — AI Grocery Companion" placeholderTextColor={colors.muted} />
            </Field>
            <Field label="Tagline">
              <TextInput testID="create-tagline" value={tagline} onChangeText={setTagline} style={inputStyle} placeholder="One-line elevator pitch" placeholderTextColor={colors.muted} />
            </Field>
            <Field label="Description">
              <TextInput testID="create-description" value={desc} onChangeText={setDesc} multiline numberOfLines={5} style={[inputStyle, { minHeight: 120, textAlignVertical: "top" }]} placeholder="What does it do, who is it for, what's built so far..." placeholderTextColor={colors.muted} />
            </Field>

            <Text style={styles.subhead}>CATEGORY</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
              {CATEGORIES.map((c) => <Chip key={c} label={c} active={category === c} onPress={() => setCategory(c)} testID={`cat-pick-${c}`} />)}
            </ScrollView>

            <Text style={styles.subhead}>STAGE</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
              {STAGES.map((s) => <Chip key={s} label={s} active={stage === s} onPress={() => setStage(s)} testID={`stage-pick-${s}`} />)}
            </ScrollView>

            <View style={{ height: spacing.lg }} />
            <Field label="Tech stack (comma separated)">
              <TextInput testID="create-tech" value={tech} onChangeText={setTech} style={inputStyle} placeholder="PyTorch, FastAPI, Expo" placeholderTextColor={colors.muted} />
            </Field>
            <Field label="Cover image URL (optional)" hint="Paste a public image URL. Cloudinary upload coming soon.">
              <TextInput testID="create-cover" value={cover} onChangeText={setCover} style={inputStyle} autoCapitalize="none" placeholder="https://..." placeholderTextColor={colors.muted} />
            </Field>
            <Field label="Demo video URL (optional)">
              <TextInput testID="create-video" value={video} onChangeText={setVideo} style={inputStyle} autoCapitalize="none" placeholder="https://youtube.com/..." placeholderTextColor={colors.muted} />
            </Field>
          </View>

          <View style={styles.card}>
            <Text style={styles.subhead}>MONETIZATION</Text>
            <View style={styles.toggleRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.toggleLabel}>Buy (one-time)</Text>
                <Text style={styles.toggleHint}>Unlocks Files & Access on payment</Text>
              </View>
              <Switch value={buy} onValueChange={setBuy} testID="toggle-buy" trackColor={{ true: colors.brand, false: colors.borderStrong }} thumbColor={colors.surface} />
            </View>
            {buy ? (
              <>
                <Field label="Buy price (INR)">
                  <TextInput testID="create-buy-price" value={buyPrice} onChangeText={setBuyPrice} style={inputStyle} keyboardType="numeric" placeholder="2999" placeholderTextColor={colors.muted} />
                </Field>
                <Field label="Files & Access (revealed after purchase)" hint="GitHub link, drive link, contact, demo creds...">
                  <TextInput testID="create-files-access" value={filesAccess} onChangeText={setFilesAccess} multiline numberOfLines={4} style={[inputStyle, { minHeight: 100, textAlignVertical: "top" }]} placeholder="github.com/...&#10;drive.google.com/..." placeholderTextColor={colors.muted} />
                </Field>
              </>
            ) : null}

            <View style={styles.toggleRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.toggleLabel}>Subscribe (monthly)</Text>
                <Text style={styles.toggleHint}>Recurring access & updates</Text>
              </View>
              <Switch value={sub} onValueChange={setSub} testID="toggle-sub" trackColor={{ true: colors.brand, false: colors.borderStrong }} thumbColor={colors.surface} />
            </View>
            {sub ? (
              <>
                <Field label="Monthly price (INR)">
                  <TextInput testID="create-sub-price" value={subPrice} onChangeText={setSubPrice} style={inputStyle} keyboardType="numeric" placeholder="299" placeholderTextColor={colors.muted} />
                </Field>
                <Field label="Subscriber perks">
                  <TextInput testID="create-sub-perks" value={subPerks} onChangeText={setSubPerks} multiline style={[inputStyle, { minHeight: 80, textAlignVertical: "top" }]} placeholder="Weekly product memo, private discord, early access" placeholderTextColor={colors.muted} />
                </Field>
              </>
            ) : null}

            <View style={styles.toggleRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.toggleLabel}>Open to investment pledges</Text>
                <Text style={styles.toggleHint}>Backers express interest (no money moves)</Text>
              </View>
              <Switch value={invest} onValueChange={setInvest} testID="toggle-invest" trackColor={{ true: colors.brand, false: colors.borderStrong }} thumbColor={colors.surface} />
            </View>
          </View>

          {err ? <Text style={styles.err}>{err}</Text> : null}
          <PrimaryButton testID="create-submit" label="Publish listing" onPress={submit} loading={busy} glowing style={{ marginTop: spacing.md }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: spacing.xl },
  kicker: { color: colors.brand, fontSize: 11, fontWeight: "700", letterSpacing: 2 },
  title: { fontSize: font.sizes.xxxl, color: colors.onSurface, fontWeight: "700", marginTop: spacing.xs, letterSpacing: -1 },
  sub: { color: colors.onSurfaceTertiary, marginBottom: spacing.xl, fontSize: font.sizes.base },
  card: {
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1, borderColor: colors.border,
    marginBottom: spacing.lg,
  },
  subhead: { fontSize: 11, color: colors.muted, marginBottom: spacing.sm, fontWeight: "700", letterSpacing: 1.5, marginTop: spacing.sm },
  chipRow: { gap: spacing.sm, paddingVertical: spacing.xs, alignItems: "center" },
  toggleRow: {
    flexDirection: "row", alignItems: "center",
    paddingVertical: spacing.md,
    borderTopWidth: 1, borderTopColor: colors.divider, marginTop: spacing.sm,
  },
  toggleLabel: { color: colors.onSurface, fontSize: font.sizes.lg, fontWeight: "600" },
  toggleHint: { color: colors.muted, fontSize: font.sizes.sm },
  err: { color: colors.error, marginTop: spacing.md },
  link: { color: colors.brand, fontWeight: "600", fontSize: font.sizes.lg, marginTop: spacing.md },
});
