import React from "react";
import { View, Text, StyleSheet, Pressable, ImageBackground } from "react-native";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { colors, spacing, radius, font, glow } from "@/src/theme";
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
      style={({ pressed }) => [styles.hero, pressed && { opacity: 0.9 }]}
    >
      <ImageBackground
        source={{
          uri:
            item.cover_image ||
            "https://images.unsplash.com/photo-1742767069929-0c663150b164?w=1080",
        }}
        style={styles.heroImg}
        imageStyle={{ borderRadius: radius.lg }}
      >
        <LinearGradient
          colors={["rgba(7,10,10,0.0)", "rgba(7,10,10,0.55)", "rgba(7,10,10,0.95)"]}
          locations={[0, 0.55, 1]}
          style={styles.heroGrad}
        >
          <View style={styles.heroBadge}>
            <View style={styles.dot} />
            <Text style={styles.heroBadgeText}>FEATURED · {item.stage.toUpperCase()}</Text>
          </View>
          <Text style={styles.heroTitle} numberOfLines={2}>
            {item.title}
          </Text>
          <Text style={styles.heroTag} numberOfLines={2}>
            {item.tagline}
          </Text>
          <View style={styles.heroMetricsRow}>
            <Text style={styles.heroMetric}>{item.buyers_count ?? 0} BUYERS</Text>
            <Text style={styles.heroMetricSep}>·</Text>
            <Text style={styles.heroMetric}>₹{Math.round(item.pledges_total ?? 0)} PLEDGED</Text>
          </View>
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
      style={({ pressed }) => [styles.card, pressed && { borderColor: colors.brand }]}
    >
      <View style={styles.imageWrap}>
        <ImageBackground
          source={{
            uri:
              item.cover_image ||
              "https://images.unsplash.com/photo-1518314916381-77a37c2a49ae?w=1080",
          }}
          style={styles.cardImg}
          imageStyle={{ borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg }}
        >
          <LinearGradient
            colors={["rgba(7,10,10,0.5)", "transparent", "rgba(7,10,10,0.8)"]}
            locations={[0, 0.4, 1]}
            style={StyleSheet.absoluteFillObject}
          />
          <View style={styles.imageTopRow}>
            {item.creator_college ? (
              <View style={styles.collegeBadge}>
                <Text style={styles.collegeBadgeText} numberOfLines={1}>
                  {item.creator_college}
                </Text>
              </View>
            ) : <View />}
            {item.creator_verified ? <VerifiedBadge /> : null}
          </View>
          <View style={styles.imageBottomRow}>
            <View style={styles.imagePill}>
              <Text style={styles.imagePillText}>{item.category}</Text>
            </View>
            <View style={styles.imagePill}>
              <Text style={styles.imagePillText}>{item.stage}</Text>
            </View>
          </View>
        </ImageBackground>
      </View>
      <View style={styles.cardBody}>
        <Text style={styles.cardTitle} numberOfLines={1}>
          {item.title}
        </Text>
        <Text style={styles.cardTag} numberOfLines={2}>
          {item.tagline}
        </Text>
        <View style={styles.metricsRow}>
          <Metric label="BUYERS" value={String(item.buyers_count ?? 0)} />
          <View style={styles.metricDivider} />
          <Metric label="SUBS" value={String(item.subscribers_count ?? 0)} />
          <View style={styles.metricDivider} />
          <Metric label="PLEDGED" value={`₹${Math.round(item.pledges_total ?? 0)}`} highlight />
        </View>
      </View>
    </Pressable>
  );
}

function Metric({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={[styles.metricVal, highlight && { color: colors.brand }]}>{value}</Text>
      <Text style={styles.metricLab}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    width: "100%",
    height: 260,
    marginBottom: spacing.xl,
    borderRadius: radius.lg,
    overflow: "hidden",
    ...glow,
    shadowOpacity: 0.25,
    shadowRadius: 22,
  },
  heroImg: { flex: 1, justifyContent: "flex-end" },
  heroGrad: { padding: spacing.xl, borderRadius: radius.lg, gap: 6 },
  heroBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    backgroundColor: "rgba(34,224,140,0.15)",
    borderWidth: 1,
    borderColor: colors.brand,
    marginBottom: spacing.sm,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.brand,
    shadowColor: colors.brand,
    shadowOpacity: 1,
    shadowRadius: 4,
  },
  heroBadgeText: { color: colors.brand, fontSize: 10, fontWeight: "700", letterSpacing: 1.2 },
  heroTitle: { color: "#fff", fontSize: 28, fontWeight: "700", letterSpacing: -0.6, marginTop: 6 },
  heroTag: { color: "rgba(234,242,236,0.82)", fontSize: font.sizes.base, lineHeight: 20 },
  heroMetricsRow: { flexDirection: "row", alignItems: "center", marginTop: spacing.md, gap: 8 },
  heroMetric: { color: colors.brand, fontSize: font.sizes.xs, fontWeight: "700", letterSpacing: 1 },
  heroMetricSep: { color: colors.muted, fontSize: font.sizes.xs },
  card: {
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.lg,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  imageWrap: { width: "100%", height: 180 },
  cardImg: { flex: 1, justifyContent: "space-between" },
  imageTopRow: { flexDirection: "row", justifyContent: "space-between", padding: spacing.md },
  imageBottomRow: { flexDirection: "row", padding: spacing.md, gap: 6 },
  imagePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.sm,
    backgroundColor: "rgba(7,10,10,0.6)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
  },
  imagePillText: { color: "#fff", fontSize: 10, fontWeight: "700", letterSpacing: 0.8 },
  collegeBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.sm,
    backgroundColor: "rgba(7,10,10,0.6)",
    maxWidth: "70%",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.15)",
  },
  collegeBadgeText: { color: "#fff", fontSize: 10, fontWeight: "600", letterSpacing: 0.6 },
  cardBody: { padding: spacing.lg, gap: 4 },
  cardTitle: { color: colors.onSurface, fontSize: font.sizes.lg, fontWeight: "700", letterSpacing: -0.2 },
  cardTag: { color: colors.onSurfaceTertiary, fontSize: font.sizes.base, marginTop: 2, lineHeight: 20 },
  metricsRow: {
    flexDirection: "row",
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    alignItems: "center",
  },
  metricDivider: { width: 1, height: 24, backgroundColor: colors.divider, marginHorizontal: 4 },
  metricVal: { color: colors.onSurface, fontSize: font.sizes.lg, fontWeight: "700" },
  metricLab: { color: colors.muted, fontSize: 10, letterSpacing: 1, fontWeight: "600", marginTop: 2 },
});
