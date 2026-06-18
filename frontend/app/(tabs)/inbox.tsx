import React, { useCallback, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator, Image } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { colors, spacing, font, radius } from "@/src/theme";
import { EmptyState } from "@/src/components";
import { api } from "@/src/api";
import { useAuth } from "@/src/auth";

type Thread = {
  listing_id: string;
  listing_title?: string;
  listing_cover?: string;
  other_user_id: string;
  other_name?: string;
  other_photo?: string;
  last_message: string;
  last_at: string;
};

export default function Inbox() {
  const router = useRouter();
  const { user } = useAuth();
  const [threads, setThreads] = useState<Thread[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!user) { setLoading(false); return; }
    try {
      const d = await api<Thread[]>("/messages/threads");
      setThreads(d);
    } catch (e) {
      console.warn(e);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useFocusEffect(useCallback(() => { setLoading(true); load(); }, [load]));

  if (!user) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <EmptyState title="Sign in to view messages" />
          <Pressable onPress={() => router.push("/login")}><Text style={styles.link}>Sign in →</Text></Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.kicker}>SIGNAL</Text>
        <Text style={styles.title}>Inbox</Text>
        <Text style={styles.sub}>Conversations with backers and creators.</Text>
      </View>
      {loading ? (
        <View style={styles.center}><ActivityIndicator color={colors.brand} /></View>
      ) : threads.length === 0 ? (
        <EmptyState title="No messages yet" subtitle="Reach out to a creator from any project page to start a conversation." />
      ) : (
        <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
          {threads.map((t) => (
            <Pressable
              key={`${t.listing_id}::${t.other_user_id}`}
              testID={`thread-${t.listing_id}-${t.other_user_id}`}
              onPress={() => router.push(`/chat/${t.listing_id}/${t.other_user_id}`)}
              style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfaceTertiary }]}
            >
              <View style={styles.avatar}>
                {t.other_photo ? (
                  <Image source={{ uri: t.other_photo }} style={styles.avatarImg} />
                ) : (
                  <Text style={styles.avatarText}>{(t.other_name || "U")[0].toUpperCase()}</Text>
                )}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle} numberOfLines={1}>{t.other_name}</Text>
                <Text style={styles.rowSub} numberOfLines={1}>{t.listing_title}</Text>
                <Text style={styles.rowMsg} numberOfLines={1}>{t.last_message}</Text>
              </View>
            </Pressable>
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  header: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.lg },
  kicker: { color: colors.brand, fontSize: 11, fontWeight: "700", letterSpacing: 2 },
  title: { fontSize: font.sizes.xxxl, color: colors.onSurface, fontWeight: "700", letterSpacing: -1, marginTop: 2 },
  sub: { color: colors.onSurfaceTertiary, fontSize: font.sizes.base, marginTop: 4 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  row: {
    flexDirection: "row", alignItems: "center", gap: spacing.md,
    paddingHorizontal: spacing.lg, paddingVertical: spacing.md,
    borderBottomWidth: 1, borderBottomColor: colors.divider,
  },
  avatar: {
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: colors.surfaceTertiary,
    alignItems: "center", justifyContent: "center",
    overflow: "hidden",
    borderWidth: 1, borderColor: colors.border,
  },
  avatarImg: { width: 48, height: 48 },
  avatarText: { color: colors.brand, fontSize: font.sizes.lg, fontWeight: "700" },
  rowTitle: { color: colors.onSurface, fontSize: font.sizes.lg, fontWeight: "600" },
  rowSub: { color: colors.muted, fontSize: font.sizes.xs, letterSpacing: 0.5 },
  rowMsg: { color: colors.onSurfaceTertiary, fontSize: font.sizes.base, marginTop: 4 },
  link: { color: colors.brand, fontWeight: "600", fontSize: font.sizes.lg, marginTop: spacing.md },
});
