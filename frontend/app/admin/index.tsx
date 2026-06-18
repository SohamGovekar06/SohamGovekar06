import React, { useCallback, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing, font, radius } from "@/src/theme";
import { Chip, EmptyState, PrimaryButton, VerifiedBadge } from "@/src/components";
import { api } from "@/src/api";
import { useAuth } from "@/src/auth";

export default function Admin() {
  const router = useRouter();
  const { user } = useAuth();
  const [tab, setTab] = useState<"listings" | "users">("listings");
  const [stats, setStats] = useState<any>(null);
  const [listings, setListings] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [s, l, u] = await Promise.all([
        api<any>("/admin/stats"),
        api<any[]>("/admin/listings"),
        api<any[]>("/admin/users"),
      ]);
      setStats(s); setListings(l); setUsers(u);
    } catch (e) { console.warn(e); } finally { setLoading(false); }
  }, []);

  useFocusEffect(useCallback(() => { setLoading(true); load(); }, [load]));

  const act = async (lid: string, action: string) => {
    await api(`/admin/listings/${lid}/action`, { method: "POST", query: { action } });
    load();
  };

  const verify = async (uid: string, current: boolean) => {
    await api(`/admin/users/${uid}/verify`, { method: "POST", query: { verified: !current } });
    load();
  };

  if (!user?.is_admin) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}><EmptyState title="Admin only" /></View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.back}>
          <Ionicons name="chevron-back" size={22} color={colors.onSurface} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.kicker}>CONSOLE</Text>
          <Text style={styles.title}>Admin</Text>
        </View>
        <View style={styles.statusPill}>
          <View style={styles.statusDot} />
          <Text style={styles.statusText}>LIVE</Text>
        </View>
      </View>
      {loading ? (
        <View style={styles.center}><ActivityIndicator color={colors.brand} /></View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 60 }}>
          <View style={styles.statsRow}>
            <Stat label="USERS" value={stats?.users} />
            <Stat label="LISTINGS" value={stats?.listings} />
            <Stat label="PURCHASES" value={stats?.purchases} />
            <Stat label="PLEDGES" value={stats?.pledges} highlight />
          </View>
          <View style={{ flexDirection: "row", gap: spacing.sm, marginBottom: spacing.lg }}>
            <Chip label="Listings" active={tab === "listings"} onPress={() => setTab("listings")} testID="admin-tab-listings" />
            <Chip label="Users" active={tab === "users"} onPress={() => setTab("users")} testID="admin-tab-users" />
          </View>

          {tab === "listings" ? (
            listings.length === 0 ? <EmptyState title="No listings" /> :
              listings.map((l) => (
                <View key={l.listing_id} style={styles.itemCard} testID={`admin-listing-${l.listing_id}`}>
                  <Pressable onPress={() => router.push(`/listing/${l.listing_id}`)}>
                    <Text style={styles.itemTitle}>{l.title}</Text>
                    <Text style={styles.itemSub}>{l.creator_name} · {l.category} · {l.status.toUpperCase()}</Text>
                  </Pressable>
                  <View style={{ flexDirection: "row", gap: spacing.sm, marginTop: spacing.md }}>
                    <PrimaryButton label="Approve" variant="secondary" onPress={() => act(l.listing_id, "approve")} style={{ flex: 1, minHeight: 42 }} testID={`approve-${l.listing_id}`} />
                    <PrimaryButton label="Reject" variant="outline" onPress={() => act(l.listing_id, "reject")} style={{ flex: 1, minHeight: 42 }} testID={`reject-${l.listing_id}`} />
                    <PrimaryButton label="Remove" variant="outline" onPress={() => act(l.listing_id, "remove")} style={{ flex: 1, minHeight: 42 }} testID={`remove-${l.listing_id}`} />
                  </View>
                </View>
              ))
          ) : (
            users.map((u) => (
              <View key={u.user_id} style={styles.itemCard}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm, flexWrap: "wrap" }}>
                  <Text style={styles.itemTitle}>{u.name}</Text>
                  {u.verified ? <VerifiedBadge /> : null}
                  {u.is_admin ? <View style={[styles.tagBadge, { backgroundColor: colors.warning }]}><Text style={styles.tagBadgeText}>ADMIN</Text></View> : null}
                </View>
                <Text style={styles.itemSub}>{u.email}{u.college ? ` · ${u.college}` : ""}</Text>
                {!u.is_admin ? (
                  <PrimaryButton label={u.verified ? "Unverify" : "Verify"} variant="outline" onPress={() => verify(u.user_id, u.verified)} style={{ marginTop: spacing.md, minHeight: 42 }} testID={`toggle-verify-${u.user_id}`} />
                ) : null}
              </View>
            ))
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function Stat({ label, value, highlight }: { label: string; value: any; highlight?: boolean }) {
  return (
    <View style={styles.statCard}>
      <Text style={[styles.statVal, highlight && { color: colors.brand }]}>{value ?? "-"}</Text>
      <Text style={styles.statLab}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  back: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  kicker: { color: colors.brand, fontSize: 10, letterSpacing: 2, fontWeight: "700" },
  title: { fontSize: font.sizes.xxl, fontWeight: "700", color: colors.onSurface, letterSpacing: -0.3 },
  statusPill: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: colors.brandSoft, borderWidth: 1, borderColor: colors.brand },
  statusDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.brand, shadowColor: colors.brand, shadowOpacity: 1, shadowRadius: 6 },
  statusText: { color: colors.brand, fontSize: 10, fontWeight: "700", letterSpacing: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  statsRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginBottom: spacing.lg },
  statCard: { flexGrow: 1, flexBasis: "47%", padding: spacing.lg, backgroundColor: colors.surfaceSecondary, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  statVal: { color: colors.onSurface, fontSize: font.sizes.xxl, fontWeight: "700", letterSpacing: -0.4 },
  statLab: { color: colors.muted, fontSize: 10, letterSpacing: 1.5, fontWeight: "700", marginTop: 2 },
  itemCard: { backgroundColor: colors.surfaceSecondary, padding: spacing.lg, borderRadius: radius.md, marginBottom: spacing.md, borderWidth: 1, borderColor: colors.border },
  itemTitle: { color: colors.onSurface, fontSize: font.sizes.lg, fontWeight: "600" },
  itemSub: { color: colors.onSurfaceTertiary, fontSize: font.sizes.sm, marginTop: 2 },
  tagBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: radius.sm },
  tagBadgeText: { color: "#000", fontSize: 9, fontWeight: "700", letterSpacing: 1 },
});
