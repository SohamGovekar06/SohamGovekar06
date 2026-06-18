import React, { useCallback, useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, RefreshControl, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import { colors, spacing, font, CATEGORIES } from "@/src/theme";
import { Chip, EmptyState } from "@/src/components";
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
      <View style={styles.header}>
        <View>
          <Text style={styles.brand}>Nexora</Text>
          <Text style={styles.tag}>Discover student-built projects</Text>
        </View>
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
        <View style={styles.center}><ActivityIndicator color={colors.brandPrimary} /></View>
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: spacing.lg, paddingTop: spacing.md, paddingBottom: 110 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
        >
          {hero ? <HeroCard item={hero} /> : null}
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
  header: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.md },
  brand: { fontSize: 28, color: colors.brand, fontWeight: "500", letterSpacing: -0.5 },
  tag: { color: colors.muted, fontSize: font.sizes.base, marginTop: 2 },
  chipRowWrap: { height: 56, justifyContent: "center", borderBottomWidth: 1, borderBottomColor: colors.border },
  chipRow: { paddingHorizontal: spacing.lg, gap: spacing.sm, alignItems: "center" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
});
