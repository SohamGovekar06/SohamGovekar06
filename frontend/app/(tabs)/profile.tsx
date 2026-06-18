import React, { useCallback, useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, Pressable, Image, TextInput, KeyboardAvoidingView, Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing, font, radius } from "@/src/theme";
import { PrimaryButton, Field, inputStyle, Chip, VerifiedBadge, EmptyState } from "@/src/components";
import { api } from "@/src/api";
import { useAuth } from "@/src/auth";

export default function Profile() {
  const router = useRouter();
  const { user, logout, refresh } = useAuth();
  const [tab, setTab] = useState<"dashboard" | "edit">("dashboard");
  const [busy, setBusy] = useState(false);

  const [name, setName] = useState(user?.name || "");
  const [college, setCollege] = useState(user?.college || "");
  const [branch, setBranch] = useState(user?.branch || "");
  const [gradYear, setGradYear] = useState(user?.grad_year ? String(user.grad_year) : "");
  const [bio, setBio] = useState(user?.bio || "");
  const [linkedin, setLinkedin] = useState(user?.linkedin || "");
  const [github, setGithub] = useState(user?.github || "");
  const [photo, setPhoto] = useState(user?.photo || "");

  const [creatorData, setCreatorData] = useState<any>(null);
  const [backerData, setBackerData] = useState<any>(null);
  const [dashTab, setDashTab] = useState<"creator" | "backer">("creator");

  const loadDash = useCallback(async () => {
    if (!user) return;
    try {
      const [c, b] = await Promise.all([
        api<any>("/dashboard/creator"),
        api<any>("/dashboard/backer"),
      ]);
      setCreatorData(c);
      setBackerData(b);
    } catch (e) { console.warn(e); }
  }, [user]);

  useFocusEffect(useCallback(() => { loadDash(); }, [loadDash]));

  if (!user) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <EmptyState title="Sign in to view your profile" />
          <Pressable onPress={() => router.push("/login")}><Text style={styles.link}>Sign in →</Text></Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const save = async () => {
    setBusy(true);
    try {
      await api("/profile", {
        method: "PATCH",
        body: {
          name, college, branch,
          grad_year: gradYear ? Number(gradYear) : null,
          bio, linkedin, github, photo,
        },
      });
      await refresh();
      setTab("dashboard");
    } finally {
      setBusy(false);
    }
  };

  const stats = creatorData?.stats || {};

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={{ paddingBottom: 130 }}>
        <LinearGradient
          colors={["rgba(34,224,140,0.12)", "transparent"]}
          style={styles.gradBg}
        />
        <View style={styles.headerCard}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
            <View style={styles.avatar}>
              {user.photo ? (
                <Image source={{ uri: user.photo }} style={styles.avatarImg} />
              ) : (
                <Text style={styles.avatarText}>{user.name?.[0]?.toUpperCase() || "U"}</Text>
              )}
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
                <Text style={styles.name} numberOfLines={1}>{user.name}</Text>
                {user.verified ? <VerifiedBadge /> : null}
              </View>
              <Text style={styles.email}>{user.email}</Text>
              {user.college ? <Text style={styles.metaLine}>{user.college} {user.branch ? `· ${user.branch}` : ""}</Text> : null}
            </View>
          </View>
          {user.is_admin ? (
            <Pressable testID="open-admin" onPress={() => router.push("/admin")} style={styles.adminBtn}>
              <Ionicons name="shield-checkmark" size={16} color={colors.brand} />
              <Text style={styles.adminBtnText}>Open admin console</Text>
              <Ionicons name="chevron-forward" size={14} color={colors.brand} />
            </Pressable>
          ) : null}
        </View>

        <View style={styles.tabRow}>
          <Chip testID="profile-tab-dash" label="Dashboard" active={tab === "dashboard"} onPress={() => setTab("dashboard")} />
          <Chip testID="profile-tab-edit" label="Edit profile" active={tab === "edit"} onPress={() => setTab("edit")} />
          <Pressable testID="profile-logout" onPress={logout} style={styles.logoutPill}>
            <Ionicons name="log-out-outline" size={14} color={colors.error} />
            <Text style={styles.logoutText}>Log out</Text>
          </Pressable>
        </View>

        {tab === "dashboard" ? (
          <View style={{ paddingHorizontal: spacing.lg }}>
            <View style={styles.statsGrid}>
              <Stat label="LISTINGS" value={stats.total_listings ?? 0} />
              <Stat label="BUYERS" value={stats.total_buyers ?? 0} />
              <Stat label="SUBSCRIBERS" value={stats.total_subscribers ?? 0} />
              <Stat label="PLEDGED" value={`₹${Math.round(stats.total_pledged ?? 0)}`} highlight />
            </View>

            <View style={styles.dashTabRow}>
              <Chip label="As creator" active={dashTab === "creator"} onPress={() => setDashTab("creator")} testID="dash-tab-creator" />
              <Chip label="As backer" active={dashTab === "backer"} onPress={() => setDashTab("backer")} testID="dash-tab-backer" />
            </View>

            {dashTab === "creator" ? (
              <>
                <SectionTitle>MY LISTINGS</SectionTitle>
                {(creatorData?.listings || []).length === 0 ? (
                  <EmptyState title="No listings yet" subtitle="Tap Create to publish your first project." />
                ) : (
                  creatorData.listings.map((l: any) => (
                    <Pressable key={l.listing_id} onPress={() => router.push(`/listing/${l.listing_id}`)} style={styles.itemRow} testID={`my-listing-${l.listing_id}`}>
                      <Text style={styles.itemTitle} numberOfLines={1}>{l.title}</Text>
                      <Text style={styles.itemSub}>{l.category} · {l.stage} · {l.buyers_count || 0} buyers · ₹{Math.round(l.pledges_total || 0)} pledged</Text>
                    </Pressable>
                  ))
                )}
                <SectionTitle>PLEDGES RECEIVED</SectionTitle>
                {(creatorData?.pledges || []).length === 0 ? (
                  <Text style={styles.emptyLine}>No pledges yet.</Text>
                ) : (
                  creatorData.pledges.map((p: any) => (
                    <View key={p.pledge_id} style={styles.itemRow}>
                      <Text style={styles.itemTitle}>₹{Math.round(p.amount)} from {p.backer_name}</Text>
                      <Text style={styles.itemSub} numberOfLines={2}>{p.listing_title} — {p.message || "No message"}</Text>
                    </View>
                  ))
                )}
              </>
            ) : (
              <>
                <SectionTitle>YOUR PURCHASES</SectionTitle>
                {(backerData?.purchases || []).length === 0 ? <Text style={styles.emptyLine}>No purchases.</Text> :
                  backerData.purchases.map((p: any) => (
                    <Pressable key={p.purchase_id} onPress={() => router.push(`/listing/${p.listing_id}`)} style={styles.itemRow}>
                      <Text style={styles.itemTitle}>{p.listing_title}</Text>
                      <Text style={styles.itemSub}>Paid ₹{Math.round(p.amount)}</Text>
                    </Pressable>
                  ))}
                <SectionTitle>ACTIVE SUBSCRIPTIONS</SectionTitle>
                {(backerData?.subscriptions || []).length === 0 ? <Text style={styles.emptyLine}>None.</Text> :
                  backerData.subscriptions.map((s: any) => (
                    <Pressable key={s.subscription_id} onPress={() => router.push(`/listing/${s.listing_id}`)} style={styles.itemRow}>
                      <Text style={styles.itemTitle}>{s.listing_title}</Text>
                      <Text style={styles.itemSub}>₹{Math.round(s.amount)}/mo · {s.status}</Text>
                    </Pressable>
                  ))}
                <SectionTitle>YOUR PLEDGES</SectionTitle>
                {(backerData?.pledges || []).length === 0 ? <Text style={styles.emptyLine}>None.</Text> :
                  backerData.pledges.map((p: any) => (
                    <Pressable key={p.pledge_id} onPress={() => router.push(`/listing/${p.listing_id}`)} style={styles.itemRow}>
                      <Text style={styles.itemTitle}>{p.listing_title}</Text>
                      <Text style={styles.itemSub}>Pledged ₹{Math.round(p.amount)}</Text>
                    </Pressable>
                  ))}
              </>
            )}
          </View>
        ) : (
          <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined}>
            <View style={{ paddingHorizontal: spacing.lg }}>
              <Field label="Name"><TextInput value={name} onChangeText={setName} style={inputStyle} testID="edit-name" placeholderTextColor={colors.muted} /></Field>
              <Field label="Photo URL"><TextInput value={photo} onChangeText={setPhoto} style={inputStyle} autoCapitalize="none" placeholder="https://..." placeholderTextColor={colors.muted} testID="edit-photo" /></Field>
              <Field label="College / University"><TextInput value={college} onChangeText={setCollege} style={inputStyle} placeholder="IIT Delhi" placeholderTextColor={colors.muted} testID="edit-college" /></Field>
              <Field label="Branch"><TextInput value={branch} onChangeText={setBranch} style={inputStyle} placeholder="Computer Science" placeholderTextColor={colors.muted} testID="edit-branch" /></Field>
              <Field label="Graduation year"><TextInput value={gradYear} onChangeText={setGradYear} style={inputStyle} keyboardType="numeric" placeholder="2026" placeholderTextColor={colors.muted} testID="edit-grad-year" /></Field>
              <Field label="Bio"><TextInput value={bio} onChangeText={setBio} multiline style={[inputStyle, { minHeight: 100, textAlignVertical: "top" }]} placeholder="Short intro..." placeholderTextColor={colors.muted} testID="edit-bio" /></Field>
              <Field label="LinkedIn URL"><TextInput value={linkedin} onChangeText={setLinkedin} style={inputStyle} autoCapitalize="none" placeholder="https://linkedin.com/in/..." placeholderTextColor={colors.muted} testID="edit-linkedin" /></Field>
              <Field label="GitHub URL"><TextInput value={github} onChangeText={setGithub} style={inputStyle} autoCapitalize="none" placeholder="https://github.com/..." placeholderTextColor={colors.muted} testID="edit-github" /></Field>
              <PrimaryButton label="Save profile" onPress={save} loading={busy} glowing testID="save-profile" />
            </View>
          </KeyboardAvoidingView>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function Stat({ label, value, highlight }: { label: string; value: any; highlight?: boolean }) {
  return (
    <View style={styles.statCard}>
      <Text style={[styles.statVal, highlight && { color: colors.brand }]}>{value}</Text>
      <Text style={styles.statLab}>{label}</Text>
    </View>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <Text style={styles.sectionTitle}>{children}</Text>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: spacing.xl },
  gradBg: { position: "absolute", top: 0, left: 0, right: 0, height: 220 },
  headerCard: { padding: spacing.lg, paddingTop: spacing.xl },
  avatar: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.surfaceTertiary, alignItems: "center", justifyContent: "center", overflow: "hidden", borderWidth: 2, borderColor: colors.brand },
  avatarImg: { width: 72, height: 72 },
  avatarText: { color: colors.brand, fontSize: font.sizes.xxl, fontWeight: "700" },
  name: { fontSize: font.sizes.xl, color: colors.onSurface, fontWeight: "700", letterSpacing: -0.3 },
  email: { color: colors.onSurfaceTertiary, fontSize: font.sizes.sm },
  metaLine: { color: colors.muted, fontSize: font.sizes.sm, marginTop: 2 },
  adminBtn: {
    flexDirection: "row", alignItems: "center", gap: spacing.sm,
    marginTop: spacing.lg, paddingVertical: spacing.md, paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: colors.brandSoft, borderWidth: 1, borderColor: colors.brand,
  },
  adminBtnText: { color: colors.brand, fontWeight: "700", fontSize: font.sizes.base, flex: 1, letterSpacing: 0.4 },
  tabRow: { flexDirection: "row", gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, alignItems: "center" },
  logoutPill: { marginLeft: "auto", paddingHorizontal: spacing.md, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.error, flexDirection: "row", alignItems: "center", gap: 4 },
  logoutText: { color: colors.error, fontSize: font.sizes.sm, fontWeight: "600" },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md, marginBottom: spacing.md },
  statCard: { flexGrow: 1, flexBasis: "47%", backgroundColor: colors.surfaceSecondary, borderRadius: radius.md, padding: spacing.lg, borderWidth: 1, borderColor: colors.border },
  statVal: { color: colors.onSurface, fontSize: font.sizes.xxl, fontWeight: "700", letterSpacing: -0.5 },
  statLab: { color: colors.muted, fontSize: 10, fontWeight: "700", letterSpacing: 1.5, marginTop: 4 },
  dashTabRow: { flexDirection: "row", gap: spacing.sm, marginVertical: spacing.md },
  sectionTitle: { color: colors.brand, fontSize: 11, fontWeight: "700", marginTop: spacing.lg, marginBottom: spacing.sm, letterSpacing: 1.8 },
  itemRow: { backgroundColor: colors.surfaceSecondary, padding: spacing.md, borderRadius: radius.md, marginBottom: spacing.sm, borderWidth: 1, borderColor: colors.border },
  itemTitle: { color: colors.onSurface, fontSize: font.sizes.lg, fontWeight: "600" },
  itemSub: { color: colors.onSurfaceTertiary, fontSize: font.sizes.sm, marginTop: 2 },
  emptyLine: { color: colors.muted, fontSize: font.sizes.base, padding: spacing.md },
  link: { color: colors.brand, fontWeight: "600", fontSize: font.sizes.lg, marginTop: spacing.md },
});
