import React, { useCallback, useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, RefreshControl, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing, font, CATEGORIES, radius } from "@/src/theme";
import { Chip, EmptyState, GridBackdrop } from "@/src/components";
import { HeroCard, ListingCard, Listing } from "@/src/listing-card";
import { api } from "@/src/api";

export default function Discover() {
  const [items, setItems] = useState<Listing[]>([]);
  const [hero, setHero] = useState<Listing | null>(null);
  const [cat, setCat] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [list, feat] = await Promise.all([
        api<Listing[]>("/listings", { auth: false, query: { category: cat ?? undefined, sort: "newest" } }),
        api<Listing[]>("/listings/featured", { auth: false }),
      ]);
      setItems(list);
      setHero(feat[0] || null);
    } catch (e: any) {
      console.warn(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [cat]);

  useFocusEffect(useCallback(() => { load(); }, [load]));
  useEffect(() => { load(); }, [load]);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <GridBackdrop />
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <View style={styles.brandDot} />
          <Text style={styles.brand}>NEXORA</Text>
        </View>
        <View style={styles.bell}>
          <Ionicons name="notifications-outline" size={20} color={colors.onSurfaceTertiary} />
        </View>
      </View>
      <View style={styles.subheader}>
        <Text style={styles.greeting}>The pipeline</Text>
        <Text style={styles.greetSub}>Discover student-built projects, ready to back.</Text>
      </View>
      <View style={styles.chipRowWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
        >
          <Chip testID="cat-all" label="All" active={!cat} onPress={() => setCat(null)} />
          {CATEGORIES.map((c) => (
            <Chip key={c} testID={`cat-${c}`} label={c} active={cat === c} onPress={() => setCat(c)} />
          ))}
        </ScrollView>
      </View>
      {loading ? (
        <View style={styles.center}><ActivityIndicator color={colors.brand} /></View>
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: spacing.lg, paddingTop: spacing.md, paddingBottom: 120 }}
          refreshControl={<RefreshControl tintColor={colors.brand} refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
        >
          {hero ? <HeroCard item={hero} /> : null}
          <View style={styles.sectionTitleRow}>
            <Text style={styles.sectionTitle}>LATEST DROPS</Text>
            <View style={styles.sectionLine} />
          </View>
          {items.length === 0 ? (
            <EmptyState title="No projects yet" subtitle="Be the first to list a project in this category." />
          ) : (
            items.map((it) => <ListingCard key={it.listing_id} item={it} />)
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: "row", paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.sm, alignItems: "center" },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 8, flex: 1 },
  brandDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.brand, shadowColor: colors.brand, shadowOpacity: 1, shadowRadius: 8 },
  brand: { fontSize: 18, color: colors.onSurface, fontWeight: "700", letterSpacing: 3 },
  bell: {
    width: 38, height: 38, borderRadius: 19,
    alignItems: "center", justifyContent: "center",
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1, borderColor: colors.border,
  },
  subheader: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.sm },
  greeting: { fontSize: font.sizes.xxxl, color: colors.onSurface, fontWeight: "700", letterSpacing: -1 },
  greetSub: { color: colors.onSurfaceTertiary, fontSize: font.sizes.base, marginTop: 4 },
  chipRowWrap: { height: 56, justifyContent: "center" },
  chipRow: { paddingHorizontal: spacing.lg, gap: spacing.sm, alignItems: "center" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  sectionTitleRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginBottom: spacing.md, marginTop: spacing.sm },
  sectionTitle: { color: colors.brand, fontSize: 11, fontWeight: "700", letterSpacing: 2 },
  sectionLine: { flex: 1, height: 1, backgroundColor: colors.border },
});
