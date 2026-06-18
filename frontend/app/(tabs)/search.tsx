import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, ScrollView, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, spacing, font, radius, STAGES } from "@/src/theme";
import { Chip, EmptyState } from "@/src/components";
import { ListingCard, Listing } from "@/src/listing-card";
import { api } from "@/src/api";

export default function Search() {
  const [q, setQ] = useState("");
  const [stage, setStage] = useState<string | null>(null);
  const [sort, setSort] = useState<"newest" | "popular" | "funded">("newest");
  const [results, setResults] = useState<Listing[]>([]);
  const [busy, setBusy] = useState(false);

  const run = async (overrides?: { q?: string; stage?: string | null; sort?: any }) => {
    setBusy(true);
    try {
      const data = await api<Listing[]>("/listings", {
        auth: false,
        query: {
          q: overrides?.q ?? q,
          stage: (overrides?.stage ?? stage) || undefined,
          sort: overrides?.sort ?? sort,
        },
      });
      setResults(data);
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>Search</Text>
        <TextInput
          testID="search-input"
          placeholder="Search projects, tech, tagline..."
          placeholderTextColor={colors.muted}
          value={q}
          onChangeText={setQ}
          onSubmitEditing={() => run()}
          returnKeyType="search"
          style={styles.input}
        />
      </View>
      <View style={styles.chipRowWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          <Chip testID="stage-all" label="Any stage" active={!stage} onPress={() => { setStage(null); run({ stage: null }); }} />
          {STAGES.map((s) => (
            <Chip key={s} testID={`stage-${s}`} label={s} active={stage === s} onPress={() => { setStage(s); run({ stage: s }); }} />
          ))}
        </ScrollView>
      </View>
      <View style={styles.chipRowWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          <Chip testID="sort-newest" label="Newest" active={sort === "newest"} onPress={() => { setSort("newest"); run({ sort: "newest" }); }} />
          <Chip testID="sort-popular" label="Most popular" active={sort === "popular"} onPress={() => { setSort("popular"); run({ sort: "popular" }); }} />
          <Chip testID="sort-funded" label="Most funded" active={sort === "funded"} onPress={() => { setSort("funded"); run({ sort: "funded" }); }} />
        </ScrollView>
      </View>
      {busy ? (
        <View style={styles.center}><ActivityIndicator color={colors.brandPrimary} /></View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 110 }}>
          {results.length === 0 ? (
            <EmptyState title="Start exploring" subtitle="Type a keyword or pick a filter to find projects." />
          ) : (
            results.map((it) => <ListingCard key={it.listing_id} item={it} />)
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  header: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.md },
  title: { fontSize: font.sizes.xxl, color: colors.onSurface, fontWeight: "500", marginBottom: spacing.md },
  input: {
    borderWidth: 1, borderColor: colors.borderStrong, borderRadius: radius.md,
    paddingHorizontal: spacing.lg, paddingVertical: 12,
    fontSize: font.sizes.lg, color: colors.onSurface, backgroundColor: colors.surfaceSecondary,
  },
  chipRowWrap: { height: 56, justifyContent: "center" },
  chipRow: { paddingHorizontal: spacing.lg, gap: spacing.sm, alignItems: "center" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
});
