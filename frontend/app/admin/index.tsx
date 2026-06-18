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
        <Pressable onPress={() => router.back()} style={styles.back}><Ionicons name="chevron-back" size={22} color={colors.onSurface} /></Pressable>
        <Text style={styles.title}>Admin</Text>
      </View>
      {loading ? (
        <View style={styles.center}><ActivityIndicator color={colors.brandPrimary} /></View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 60 }}>
          <View style={styles.statsRow}>
            <Stat label="Users" value={stats?.users} />
            <Stat label="Listings" value={stats?.listings} />
            <Stat label="Purchases" value={stats?.purchases} />
            <Stat label="Pledges" value={stats?.pledges} />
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
                    <Text style={styles.itemSub}>{l.creator_name} • {l.category} • status: {l.status}</Text>
                  </Pressable>
                  <View style={{ flexDirection: "row", gap: spacing.sm, marginTop: spacing.sm }}>
                    <PrimaryButton label="Approve" variant="secondary" onPress={() => act(l.listing_id, "approve")} style={{ flex: 1, minHeight: 40 }} testID={`approve-${l.listing_id}`} />
                    <PrimaryButton label="Reject" variant="outline" onPress={() => act(l.listing_id, "reject")} style={{ flex: 1, minHeight: 40 }} testID={`reject-${l.listing_id}`} />
                    <PrimaryButton label="Remove" variant="outline" onPress={() => act(l.listing_id, "remove")} style={{ flex: 1, minHeight: 40 }} testID={`remove-${l.listing_id}`} />
                  </View>
                </View>
              ))
          ) : (
            users.map((u) => (
              <View key={u.user_id} style={styles.itemCard}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
                  <Text style={styles.itemTitle}>{u.name}</Text>
                  {u.verified ? <VerifiedBadge /> : null}
                  {u.is_admin ? <View style={[styles.tagBadge, { backgroundColor: colors.warning }]}><Text style={styles.tagBadgeText}>Admin</Text></View> : null}
                </View>
                <Text style={styles.itemSub}>{u.email}{u.college ? ` • ${u.college}` : ""}</Text>
                {!u.is_admin ? (
                  <PrimaryButton label={u.verified ? "Unverify" : "Verify"} variant="outline" onPress={() => verify(u.user_id, u.verified)} style={{ marginTop: spacing.sm, minHeight: 40 }} testID={`toggle-verify-${u.user_id}`} />
                ) : null}
              </View>
            ))
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function Stat({ label, value }: { label: string; value: any }) {
  return (
    <View style={styles.statCard}>
      <Text style={styles.statVal}>{value ?? "-"}</Text>
      <Text style={styles.statLab}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  back: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  title: { fontSize: font.sizes.xxl, fontWeight: "500", color: colors.onSurface },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  statsRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginBottom: spacing.lg },
  statCard: { flexGrow: 1, flexBasis: "47%", padding: spacing.md, backgroundColor: colors.surfaceSecondary, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  statVal: { color: colors.onSurface, fontSize: font.sizes.xl, fontWeight: "500" },
  statLab: { color: colors.muted, fontSize: font.sizes.sm },
  itemCard: { backgroundColor: colors.surfaceSecondary, padding: spacing.md, borderRadius: radius.md, marginBottom: spacing.md, borderWidth: 1, borderColor: colors.border },
  itemTitle: { color: colors.onSurface, fontSize: font.sizes.lg, fontWeight: "500" },
  itemSub: { color: colors.muted, fontSize: font.sizes.sm, marginTop: 2 },
  tagBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: radius.sm },
  tagBadgeText: { color: "#fff", fontSize: font.sizes.xs, fontWeight: "500" },
});
