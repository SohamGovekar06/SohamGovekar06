import React from "react";
import { View, Text, StyleSheet, Pressable, ImageBackground } from "react-native";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { colors, spacing, radius, font } from "@/src/theme";
import { Tag, VerifiedBadge } from "@/src/components";

export type Listing = {
  listing_id: string;
  title: string;
  tagline: string;
  description?: string;
  category: string;
  stage: string;
  cover_image?: string | null;
  creator_name?: string;
  creator_college?: string;
  creator_verified?: boolean;
  buyers_count?: number;
  subscribers_count?: number;
  pledges_total?: number;
  buy_enabled?: boolean;
  buy_price?: number | null;
  subscribe_enabled?: boolean;
  subscribe_price?: number | null;
  invest_enabled?: boolean;
  tech_stack?: string[];
};

export function HeroCard({ item }: { item: Listing }) {
  const router = useRouter();
  return (
    <Pressable
      testID={`hero-${item.listing_id}`}
      onPress={() => router.push(`/listing/${item.listing_id}`)}
      style={styles.hero}
    >
      <ImageBackground
        source={{ uri: item.cover_image || "https://images.unsplash.com/photo-1742767069929-0c663150b164?w=1080" }}
        style={styles.heroImg}
        imageStyle={{ borderRadius: radius.lg }}
      >
        <LinearGradient
          colors={["transparent", "rgba(13,59,46,0.85)"]}
          style={styles.heroGrad}
        >
          <View style={{ flexDirection: "row", gap: 6 }}>
            <View style={styles.heroPill}><Text style={styles.heroPillText}>Featured</Text></View>
            <View style={styles.heroPill}><Text style={styles.heroPillText}>{item.stage}</Text></View>
          </View>
          <Text style={styles.heroTitle} numberOfLines={2}>{item.title}</Text>
          <Text style={styles.heroTag} numberOfLines={1}>{item.tagline}</Text>
        </LinearGradient>
      </ImageBackground>
    </Pressable>
  );
}

export function ListingCard({ item }: { item: Listing }) {
  const router = useRouter();
  return (
    <Pressable
      testID={`listing-card-${item.listing_id}`}
      onPress={() => router.push(`/listing/${item.listing_id}`)}
      style={styles.card}
    >
      <View style={styles.imageWrap}>
        <ImageBackground
          source={{ uri: item.cover_image || "https://images.unsplash.com/photo-1518314916381-77a37c2a49ae?w=1080" }}
          style={styles.cardImg}
          imageStyle={{ borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg }}
        >
          {item.creator_college ? (
            <View style={styles.collegeBadge}>
              <Text style={styles.collegeBadgeText} numberOfLines={1}>{item.creator_college}</Text>
            </View>
          ) : null}
          {item.creator_verified ? (
            <View style={styles.verifiedOverlay}><VerifiedBadge /></View>
          ) : null}
        </ImageBackground>
      </View>
      <View style={styles.cardBody}>
        <View style={{ flexDirection: "row", gap: 6, marginBottom: 6, flexWrap: "wrap" }}>
          <Tag label={item.category} />
          <Tag label={item.stage} />
        </View>
        <Text style={styles.cardTitle} numberOfLines={1}>{item.title}</Text>
        <Text style={styles.cardTag} numberOfLines={2}>{item.tagline}</Text>
        <View style={styles.metricsRow}>
          <Metric label="Buyers" value={String(item.buyers_count ?? 0)} />
          <Metric label="Subs" value={String(item.subscribers_count ?? 0)} />
          <Metric label="Pledged" value={`₹${Math.round(item.pledges_total ?? 0)}`} />
        </View>
      </View>
    </Pressable>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={styles.metricVal}>{value}</Text>
      <Text style={styles.metricLab}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { width: "100%", height: 240, marginBottom: spacing.lg },
  heroImg: { flex: 1, justifyContent: "flex-end" },
  heroGrad: { padding: spacing.lg, borderRadius: radius.lg, gap: 6 },
  heroPill: { backgroundColor: "rgba(255,255,255,0.18)", paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.sm },
  heroPillText: { color: "#fff", fontSize: font.sizes.xs, fontWeight: "500" },
  heroTitle: { color: "#fff", fontSize: font.sizes.xxl, fontWeight: "500", marginTop: 6 },
  heroTag: { color: "rgba(255,255,255,0.85)", fontSize: font.sizes.base },
  card: {
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.lg,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  imageWrap: { width: "100%", height: 160 },
  cardImg: { flex: 1, justifyContent: "flex-start", flexDirection: "row" },
  collegeBadge: {
    margin: spacing.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.sm,
    backgroundColor: "rgba(0,0,0,0.6)",
    maxWidth: "70%",
  },
  collegeBadgeText: { color: "#fff", fontSize: font.sizes.xs, fontWeight: "500" },
  verifiedOverlay: { position: "absolute", right: spacing.md, top: spacing.md },
  cardBody: { padding: spacing.lg },
  cardTitle: { color: colors.onSurface, fontSize: font.sizes.lg, fontWeight: "500" },
  cardTag: { color: colors.muted, fontSize: font.sizes.base, marginTop: 2 },
  metricsRow: { flexDirection: "row", marginTop: spacing.md, paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.divider },
  metricVal: { color: colors.onSurface, fontSize: font.sizes.lg, fontWeight: "500" },
  metricLab: { color: colors.muted, fontSize: font.sizes.xs },
});
