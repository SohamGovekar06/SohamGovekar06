import React, { useCallback, useRef, useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, TextInput, Pressable, KeyboardAvoidingView, Platform, ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing, font, radius } from "@/src/theme";
import { api } from "@/src/api";
import { useAuth } from "@/src/auth";

type Msg = { message_id: string; from_user_id: string; from_name?: string; body: string; created_at: string };

export default function Chat() {
  const { listingId, peerId } = useLocalSearchParams<{ listingId: string; peerId: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [peer, setPeer] = useState<any>(null);
  const scrollRef = useRef<ScrollView>(null);

  const load = useCallback(async () => {
    try {
      const [m, p] = await Promise.all([
        api<Msg[]>(`/messages/${listingId}/${peerId}`),
        api<any>(`/users/${peerId}`, { auth: false }),
      ]);
      setMsgs(m);
      setPeer(p);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: false }), 100);
    } catch (e) { console.warn(e); } finally { setLoading(false); }
  }, [listingId, peerId]);

  useFocusEffect(useCallback(() => { setLoading(true); load(); }, [load]));

  const send = async () => {
    if (!text.trim() || !user) return;
    const body = text.trim();
    setText("");
    try {
      await api("/messages", { method: "POST", body: { listing_id: listingId, to_user_id: peerId, body } });
      await load();
    } catch (e: any) { console.warn(e); }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.back} testID="chat-back">
          <Ionicons name="chevron-back" size={22} color={colors.onSurface} />
        </Pressable>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{(peer?.name || "U")[0]?.toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.title} numberOfLines={1}>{peer?.name || "Conversation"}</Text>
          <Text style={styles.sub}>Active now</Text>
        </View>
      </View>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        {loading ? (
          <View style={styles.center}><ActivityIndicator color={colors.brand} /></View>
        ) : (
          <ScrollView ref={scrollRef} contentContainerStyle={{ padding: spacing.lg, gap: spacing.sm }}>
            {msgs.map((m) => {
              const mine = m.from_user_id === user?.user_id;
              return (
                <View key={m.message_id} style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleTheirs]}>
                  <Text style={[styles.bubbleText, mine && { color: colors.onBrandPrimary }]}>{m.body}</Text>
                </View>
              );
            })}
          </ScrollView>
        )}
        <View style={styles.inputBar}>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="Type a message..."
            placeholderTextColor={colors.muted}
            style={styles.input}
            testID="chat-input"
            onSubmitEditing={send}
          />
          <Pressable onPress={send} style={styles.sendBtn} testID="chat-send">
            <Ionicons name="arrow-up" size={20} color={colors.onBrandPrimary} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  back: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.surfaceTertiary, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.border },
  avatarText: { color: colors.brand, fontSize: font.sizes.base, fontWeight: "700" },
  title: { fontSize: font.sizes.lg, color: colors.onSurface, fontWeight: "700" },
  sub: { color: colors.brand, fontSize: 10, letterSpacing: 1, fontWeight: "600" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  bubble: { maxWidth: "80%", padding: spacing.md, borderRadius: radius.md },
  bubbleMine: { backgroundColor: colors.brand, alignSelf: "flex-end", borderBottomRightRadius: 4 },
  bubbleTheirs: { backgroundColor: colors.surfaceSecondary, alignSelf: "flex-start", borderBottomLeftRadius: 4, borderWidth: 1, borderColor: colors.border },
  bubbleText: { color: colors.onSurface, fontSize: font.sizes.base, lineHeight: 20 },
  inputBar: { flexDirection: "row", padding: spacing.md, gap: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surfaceAlt, alignItems: "center" },
  input: { flex: 1, borderWidth: 1, borderColor: colors.borderStrong, borderRadius: radius.pill, paddingHorizontal: spacing.lg, paddingVertical: 12, color: colors.onSurface, fontSize: font.sizes.base, backgroundColor: colors.surfaceSecondary },
  sendBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.brand, alignItems: "center", justifyContent: "center", shadowColor: colors.brand, shadowOpacity: 0.5, shadowRadius: 12 },
});
