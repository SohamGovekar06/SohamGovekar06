import React, { useCallback, useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, ImageBackground, Pressable, TextInput,
  ActivityIndicator, KeyboardAvoidingView, Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing, font, radius, glow } from "@/src/theme";
import { Tag, PrimaryButton, VerifiedBadge, Field, inputStyle } from "@/src/components";
import { api } from "@/src/api";
import { useAuth } from "@/src/auth";

export default function ListingDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [item, setItem] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const [pledgeAmt, setPledgeAmt] = useState("");
  const [pledgeMsg, setPledgeMsg] = useState("");
  const [showPledge, setShowPledge] = useState(false);
  const [showInquiry, setShowInquiry] = useState(false);
  const [inquiry, setInquiry] = useState("");

  const load = useCallback(async () => {
    try {
      const d = await api<any>(`/listings/${id}`, { auth: !!user });
      setItem(d);
    } catch (e) { console.warn(e); } finally { setLoading(false); }
  }, [id, user]);

  useFocusEffect(useCallback(() => { setLoading(true); load(); }, [load]));

  const showToast = (m: string) => { setToast(m); setTimeout(() => setToast(""), 2500); };
  const requireLogin = () => { if (!user) { router.push("/login"); return false; } return true; };

  const buy = async () => {
    if (!requireLogin()) return;
    setBusy("buy");
    try { await api(`/listings/${id}/buy`, { method: "POST" }); showToast("Purchase successful — files unlocked"); load(); }
    catch (e: any) { showToast(e.message || "Failed"); }
    finally { setBusy(null); }
  };

  const subscribe = async () => {
    if (!requireLogin()) return;
    setBusy("sub");
    try { await api(`/listings/${id}/subscribe`, { method: "POST" }); showToast("Subscribed (test mode)"); load(); }
    catch (e: any) { showToast(e.message || "Failed"); }
    finally { setBusy(null); }
  };

  const pledge = async () => {
    if (!requireLogin()) return;
    const amt = Number(pledgeAmt);
    if (!amt || amt <= 0) { showToast("Enter a valid amount"); return; }
    setBusy("pledge");
    try {
      await api(`/listings/${id}/pledge`, { method: "POST", body: { amount: amt, message: pledgeMsg } });
      showToast("Pledge sent to creator");
      setShowPledge(false); setPledgeAmt(""); setPledgeMsg(""); load();
    } catch (e: any) { showToast(e.message || "Failed"); }
    finally { setBusy(null); }
  };

  const sendInquiry = async () => {
    if (!requireLogin()) return;
    if (!inquiry.trim()) return;
    try {
      await api("/messages", { method: "POST", body: { listing_id: id, to_user_id: item.creator_id, body: inquiry } });
      setShowInquiry(false); setInquiry("");
      showToast("Message sent");
      router.push(`/chat/${id}/${item.creator_id}`);
    } catch (e: any) { showToast(e.message || "Failed"); }
  };

  const del = async () => {
    if (!item) return;
    setBusy("del");
    try { await api(`/listings/${id}`, { method: "DELETE" }); router.replace("/(tabs)"); }
    catch (e: any) { showToast(e.message || "Failed"); }
    finally { setBusy(null); }
  };

  if (loading || !item) {
    return <SafeAreaView style={styles.safe}><View style={styles.center}><ActivityIndicator color={colors.brand} /></View></SafeAreaView>;
  }

  const isOwner = user?.user_id === item.creator_id;

  return (
    <View style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ paddingBottom: 140 }} showsVerticalScrollIndicator={false}>
          <View style={styles.coverWrap}>
            <ImageBackground
              source={{ uri: item.cover_image || "https://images.unsplash.com/photo-1742767069929-0c663150b164?w=1080" }}
              style={styles.cover}
              resizeMode="cover"
            >
              <LinearGradient
                colors={["rgba(7,10,10,0.3)", "rgba(7,10,10,0.5)", "rgba(7,10,10,1)"]}
                locations={[0, 0.4, 1]}
                style={StyleSheet.absoluteFillObject}
              />
              <SafeAreaView edges={["top"]} style={{ width: "100%" }}>
                <View style={styles.topBar}>
                  <Pressable onPress={() => router.back()} testID="back-button" style={styles.iconBtn}>
                    <Ionicons name="chevron-back" size={22} color="#fff" />
                  </Pressable>
                  {isOwner ? (
                    <Pressable onPress={del} testID="delete-listing" style={styles.iconBtn}>
                      <Ionicons name="trash-outline" size={20} color="#fff" />
                    </Pressable>
                  ) : <View style={styles.iconBtn} />}
                </View>
              </SafeAreaView>
              <View style={styles.coverContent}>
                <View style={styles.pillRow}>
                  <View style={styles.pillBrand}>
                    <View style={styles.dot} />
                    <Text style={styles.pillBrandText}>{item.category.toUpperCase()}</Text>
                  </View>
                  <View style={styles.pill}><Text style={styles.pillText}>{item.stage}</Text></View>
                </View>
                <Text style={styles.coverTitle}>{item.title}</Text>
                <Text style={styles.coverTag}>{item.tagline}</Text>
              </View>
            </ImageBackground>
          </View>

          <View style={styles.body}>
            <View style={styles.creatorRow}>
              <View style={styles.avatar}><Text style={styles.avatarText}>{(item.creator_name || "C")[0]}</Text></View>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                  <Text style={styles.creatorName}>{item.creator_name}</Text>
                  {item.creator_verified ? <VerifiedBadge /> : null}
                </View>
                {item.creator_college ? <Text style={styles.creatorMeta}>{item.creator_college}</Text> : null}
              </View>
              {!isOwner ? (
                <Pressable testID="open-inquiry" onPress={() => { if (requireLogin()) setShowInquiry(true); }} style={styles.iconChip}>
                  <Ionicons name="chatbubble-ellipses-outline" size={18} color={colors.brand} />
                </Pressable>
              ) : null}
            </View>

            <View style={styles.statsRow}>
              <Stat label="BUYERS" value={String(item.buyers_count || 0)} />
              <Stat label="SUBS" value={String(item.subscribers_count || 0)} />
              <Stat label="PLEDGED" value={`₹${Math.round(item.pledges_total || 0)}`} highlight />
            </View>

            {item.tech_stack?.length ? (
              <View style={styles.tagsWrap}>
                {item.tech_stack.map((t: string) => <Tag key={t} label={t} />)}
              </View>
            ) : null}

            <Section title="THE VISION">
              <Text style={styles.body2}>{item.description}</Text>
            </Section>

            {item.demo_video ? (
              <Section title="DEMO">
                <Text style={styles.link} numberOfLines={1}>{item.demo_video}</Text>
              </Section>
            ) : null}

            {item.subscribe_enabled && item.subscribe_perks ? (
              <Section title="SUBSCRIBER PERKS">
                <Text style={styles.body2}>{item.subscribe_perks}</Text>
              </Section>
            ) : null}

            <Section title={`FILES & ACCESS ${item.has_access ? "" : "· LOCKED"}`}>
              {item.has_access && item.files_access ? (
                <View style={styles.accessBox}>
                  <View style={styles.accessHeader}>
                    <Ionicons name="lock-open" size={14} color={colors.brand} />
                    <Text style={styles.accessHeaderText}>UNLOCKED</Text>
                  </View>
                  <Text style={styles.accessText}>{item.files_access}</Text>
                </View>
              ) : (
                <View style={styles.lockedBox}>
                  <Ionicons name="lock-closed" size={18} color={colors.muted} />
                  <Text style={styles.lockedText}>Buy this project to reveal source links, design files and contact details.</Text>
                </View>
              )}
            </Section>

            <Text style={styles.disclaimer}>
              Pledges on Nexora are expressions of interest, not binding investments. Real terms are finalized off-platform.
            </Text>
          </View>
        </ScrollView>

        {!isOwner && (item.buy_enabled || item.subscribe_enabled || item.invest_enabled) ? (
          <LinearGradient
            colors={["rgba(7,10,10,0)", "rgba(7,10,10,0.95)", "rgba(7,10,10,1)"]}
            locations={[0, 0.3, 1]}
            style={styles.stickyBar}
          >
            <View style={styles.stickyInner}>
              {item.buy_enabled ? (
                <PrimaryButton
                  testID="buy-button"
                  label={`Buy · ₹${Math.round(item.buy_price || 0)}`}
                  onPress={buy}
                  loading={busy === "buy"}
                  glowing
                  style={{ flex: 1.2 }}
                />
              ) : null}
              {item.subscribe_enabled ? (
                <PrimaryButton
                  testID="subscribe-button"
                  label={`Sub ₹${Math.round(item.subscribe_price || 0)}/mo`}
                  onPress={subscribe}
                  loading={busy === "sub"}
                  variant="secondary"
                  style={{ flex: 1 }}
                />
              ) : null}
              {item.invest_enabled ? (
                <PrimaryButton
                  testID="invest-button"
                  label="Invest"
                  onPress={() => { if (requireLogin()) setShowPledge(true); }}
                  variant="outline"
                  style={{ flex: 0.8 }}
                />
              ) : null}
            </View>
          </LinearGradient>
        ) : null}

        {showPledge ? (
          <Pressable style={styles.modalOverlay} onPress={() => setShowPledge(false)}>
            <Pressable style={styles.modalCard} onPress={(e) => e.stopPropagation()}>
              <Text style={styles.modalKicker}>EXPRESS INTEREST</Text>
              <Text style={styles.modalTitle}>Investment pledge</Text>
              <Text style={styles.modalSub}>Not a binding transaction. The creator will be notified instantly.</Text>
              <Field label="Pledge amount (INR)">
                <TextInput testID="pledge-amount" value={pledgeAmt} onChangeText={setPledgeAmt} keyboardType="numeric" style={inputStyle} placeholder="50000" placeholderTextColor={colors.muted} />
              </Field>
              <Field label="Message (optional)">
                <TextInput testID="pledge-message" value={pledgeMsg} onChangeText={setPledgeMsg} multiline style={[inputStyle, { minHeight: 80, textAlignVertical: "top" }]} placeholder="I'd like to learn more about traction..." placeholderTextColor={colors.muted} />
              </Field>
              <PrimaryButton testID="pledge-submit" label="Send pledge" onPress={pledge} loading={busy === "pledge"} glowing />
            </Pressable>
          </Pressable>
        ) : null}

        {showInquiry ? (
          <Pressable style={styles.modalOverlay} onPress={() => setShowInquiry(false)}>
            <Pressable style={styles.modalCard} onPress={(e) => e.stopPropagation()}>
              <Text style={styles.modalKicker}>MESSAGE</Text>
              <Text style={styles.modalTitle}>{item.creator_name}</Text>
              <Field label="Your message">
                <TextInput testID="inquiry-body" value={inquiry} onChangeText={setInquiry} multiline style={[inputStyle, { minHeight: 100, textAlignVertical: "top" }]} placeholder="Hi! Interested in your project..." placeholderTextColor={colors.muted} />
              </Field>
              <PrimaryButton testID="inquiry-send" label="Send message" onPress={sendInquiry} glowing />
            </Pressable>
          </Pressable>
        ) : null}

        {toast ? (
          <View style={styles.toast} testID="toast">
            <View style={styles.toastDot} />
            <Text style={styles.toastText}>{toast}</Text>
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </View>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ marginTop: spacing.xl }}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function Stat({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <View style={styles.statCard}>
      <Text style={[styles.statVal, highlight && { color: colors.brand }]}>{value}</Text>
      <Text style={styles.statLab}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  coverWrap: { width: "100%", overflow: "hidden" },
  cover: { width: "100%", height: 360, justifyContent: "space-between" },
  topBar: { flexDirection: "row", justifyContent: "space-between", padding: spacing.lg },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(7,10,10,0.6)", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "rgba(255,255,255,0.15)" },
  coverContent: { padding: spacing.xl },
  pillRow: { flexDirection: "row", gap: 6, marginBottom: spacing.sm },
  pillBrand: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: "rgba(34,224,140,0.15)", borderWidth: 1, borderColor: colors.brand },
  pillBrandText: { color: colors.brand, fontSize: 10, fontWeight: "700", letterSpacing: 1.2 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.brand },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.sm, backgroundColor: "rgba(7,10,10,0.5)", borderWidth: 1, borderColor: "rgba(255,255,255,0.18)" },
  pillText: { color: "#fff", fontSize: 11, fontWeight: "600", letterSpacing: 0.6 },
  coverTitle: { color: "#fff", fontSize: 30, fontWeight: "700", letterSpacing: -0.8, marginTop: 6 },
  coverTag: { color: "rgba(255,255,255,0.85)", fontSize: font.sizes.lg, marginTop: 4, lineHeight: 22 },
  body: { padding: spacing.lg, gap: spacing.sm },
  creatorRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingBottom: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.divider },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surfaceTertiary, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.borderStrong },
  avatarText: { color: colors.brand, fontSize: font.sizes.lg, fontWeight: "700" },
  creatorName: { color: colors.onSurface, fontSize: font.sizes.lg, fontWeight: "600" },
  creatorMeta: { color: colors.muted, fontSize: font.sizes.sm },
  iconChip: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: colors.brandSoft, borderWidth: 1, borderColor: colors.brand },
  statsRow: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.lg },
  statCard: { flex: 1, padding: spacing.md, backgroundColor: colors.surfaceSecondary, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  statVal: { color: colors.onSurface, fontSize: font.sizes.xxl, fontWeight: "700" },
  statLab: { color: colors.muted, fontSize: 10, fontWeight: "700", letterSpacing: 1.5, marginTop: 2 },
  tagsWrap: { flexDirection: "row", flexWrap: "wrap", marginTop: spacing.lg },
  sectionTitle: { color: colors.brand, fontSize: 11, fontWeight: "700", letterSpacing: 2, marginBottom: spacing.sm },
  body2: { color: colors.onSurfaceSecondary, fontSize: font.sizes.lg, lineHeight: 24 },
  link: { color: colors.brand, fontSize: font.sizes.base },
  accessBox: { padding: spacing.md, backgroundColor: colors.brandSoft, borderRadius: radius.md, borderWidth: 1, borderColor: colors.brand },
  accessHeader: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: spacing.sm },
  accessHeaderText: { color: colors.brand, fontSize: 10, fontWeight: "700", letterSpacing: 1.5 },
  accessText: { color: colors.onSurface, fontSize: font.sizes.base, lineHeight: 22 },
  lockedBox: { flexDirection: "row", alignItems: "center", gap: spacing.sm, padding: spacing.md, backgroundColor: colors.surfaceSecondary, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  lockedText: { color: colors.onSurfaceTertiary, fontSize: font.sizes.base, flex: 1, lineHeight: 20 },
  disclaimer: { color: colors.muted, fontSize: font.sizes.sm, marginTop: spacing.xl, fontStyle: "italic", lineHeight: 18 },
  stickyBar: { position: "absolute", bottom: 0, left: 0, right: 0, paddingTop: spacing.xxl },
  stickyInner: { flexDirection: "row", gap: spacing.sm, paddingHorizontal: spacing.lg, paddingBottom: spacing.xl, paddingTop: spacing.md },
  modalOverlay: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.7)", alignItems: "center", justifyContent: "center", padding: spacing.lg },
  modalCard: { width: "100%", maxWidth: 480, backgroundColor: colors.surfaceSecondary, borderRadius: radius.lg, padding: spacing.xl, borderWidth: 1, borderColor: colors.border, ...glow, shadowOpacity: 0.4 },
  modalKicker: { color: colors.brand, fontSize: 11, fontWeight: "700", letterSpacing: 2 },
  modalTitle: { fontSize: font.sizes.xxl, color: colors.onSurface, fontWeight: "700", letterSpacing: -0.3, marginBottom: spacing.xs },
  modalSub: { fontSize: font.sizes.sm, color: colors.muted, marginBottom: spacing.lg, lineHeight: 18 },
  toast: { position: "absolute", bottom: 120, left: spacing.lg, right: spacing.lg, padding: spacing.md, backgroundColor: colors.surfaceElevated, borderRadius: radius.md, borderWidth: 1, borderColor: colors.brand, flexDirection: "row", alignItems: "center", gap: spacing.sm },
  toastDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.brand },
  toastText: { color: colors.onSurface, fontSize: font.sizes.base, flex: 1, fontWeight: "500" },
});
