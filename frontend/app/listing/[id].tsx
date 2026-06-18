import React, { useCallback, useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, ImageBackground, Pressable, TextInput,
  ActivityIndicator, KeyboardAvoidingView, Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing, font, radius } from "@/src/theme";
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

  const requireLogin = () => {
    if (!user) { router.push("/login"); return false; }
    return true;
  };

  const buy = async () => {
    if (!requireLogin()) return;
    setBusy("buy");
    try {
      await api(`/listings/${id}/buy`, { method: "POST" });
      showToast("Purchase successful (test mode)");
      load();
    } catch (e: any) {
      showToast(e.message || "Failed");
    } finally { setBusy(null); }
  };

  const subscribe = async () => {
    if (!requireLogin()) return;
    setBusy("sub");
    try {
      await api(`/listings/${id}/subscribe`, { method: "POST" });
      showToast("Subscribed (test mode)");
      load();
    } catch (e: any) {
      showToast(e.message || "Failed");
    } finally { setBusy(null); }
  };

  const pledge = async () => {
    if (!requireLogin()) return;
    const amt = Number(pledgeAmt);
    if (!amt || amt <= 0) { showToast("Enter a valid amount"); return; }
    setBusy("pledge");
    try {
      await api(`/listings/${id}/pledge`, { method: "POST", body: { amount: amt, message: pledgeMsg } });
      showToast("Pledge sent to creator");
      setShowPledge(false); setPledgeAmt(""); setPledgeMsg("");
      load();
    } catch (e: any) {
      showToast(e.message || "Failed");
    } finally { setBusy(null); }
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
    try {
      await api(`/listings/${id}`, { method: "DELETE" });
      router.replace("/(tabs)");
    } catch (e: any) {
      showToast(e.message || "Failed");
    } finally { setBusy(null); }
  };

  if (loading || !item) {
    return <SafeAreaView style={styles.safe}><View style={styles.center}><ActivityIndicator color={colors.brandPrimary} /></View></SafeAreaView>;
  }

  const isOwner = user?.user_id === item.creator_id;

  return (
    <View style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ paddingBottom: 130 }}>
          <ImageBackground
            source={{ uri: item.cover_image || "https://images.unsplash.com/photo-1742767069929-0c663150b164?w=1080" }}
            style={styles.cover}
          >
            <LinearGradient colors={["rgba(0,0,0,0.4)", "transparent", "rgba(13,59,46,0.85)"]} style={styles.coverGrad}>
              <SafeAreaView edges={["top"]}>
                <View style={styles.topBar}>
                  <Pressable onPress={() => router.back()} testID="back-button" style={styles.iconBtn}>
                    <Ionicons name="chevron-back" size={22} color="#fff" />
                  </Pressable>
                  {isOwner ? (
                    <Pressable onPress={del} testID="delete-listing" style={styles.iconBtn}>
                      <Ionicons name="trash-outline" size={20} color="#fff" />
                    </Pressable>
                  ) : null}
                </View>
              </SafeAreaView>
              <View style={styles.coverContent}>
                <View style={{ flexDirection: "row", gap: 6, marginBottom: 8 }}>
                  <View style={styles.pill}><Text style={styles.pillText}>{item.category}</Text></View>
                  <View style={styles.pill}><Text style={styles.pillText}>{item.stage}</Text></View>
                </View>
                <Text style={styles.coverTitle}>{item.title}</Text>
                <Text style={styles.coverTag}>{item.tagline}</Text>
              </View>
            </LinearGradient>
          </ImageBackground>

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
            </View>

            <View style={styles.tagsWrap}>
              {(item.tech_stack || []).map((t: string) => <Tag key={t} label={t} />)}
            </View>

            <Text style={styles.section}>The vision</Text>
            <Text style={styles.body2}>{item.description}</Text>

            <View style={styles.statsRow}>
              <Stat label="Buyers" value={String(item.buyers_count || 0)} />
              <Stat label="Subscribers" value={String(item.subscribers_count || 0)} />
              <Stat label="Pledged" value={`₹${Math.round(item.pledges_total || 0)}`} />
            </View>

            {item.demo_video ? (
              <>
                <Text style={styles.section}>Demo</Text>
                <Text style={styles.link}>{item.demo_video}</Text>
              </>
            ) : null}

            {item.subscribe_enabled && item.subscribe_perks ? (
              <>
                <Text style={styles.section}>Subscriber perks</Text>
                <Text style={styles.body2}>{item.subscribe_perks}</Text>
              </>
            ) : null}

            <Text style={styles.section}>Files & Access {item.has_access ? "" : "(Locked)"}</Text>
            {item.has_access && item.files_access ? (
              <View style={styles.accessBox}><Text style={styles.accessText}>{item.files_access}</Text></View>
            ) : (
              <View style={styles.lockedBox}>
                <Ionicons name="lock-closed" size={18} color={colors.muted} />
                <Text style={styles.lockedText}>Buy to unlock source links, design files and contact details.</Text>
              </View>
            )}

            {!isOwner ? (
              <Pressable testID="open-inquiry" onPress={() => { if (requireLogin()) setShowInquiry(true); }} style={styles.inquiryBtn}>
                <Ionicons name="chatbubble-ellipses-outline" size={18} color={colors.brandPrimary} />
                <Text style={styles.inquiryText}>Message creator</Text>
              </Pressable>
            ) : null}

            <Text style={styles.disclaimer}>Pledges are expressions of interest. They are not binding investments — real terms are finalized off-platform.</Text>
          </View>
        </ScrollView>

        {/* Sticky bottom bar */}
        {!isOwner && (item.buy_enabled || item.subscribe_enabled || item.invest_enabled) ? (
          <View style={styles.stickyBar}>
            {item.buy_enabled ? (
              <PrimaryButton
                testID="buy-button"
                label={`Buy ₹${Math.round(item.buy_price || 0)}`}
                onPress={buy}
                loading={busy === "buy"}
                style={{ flex: 1 }}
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
                style={{ flex: 1 }}
              />
            ) : null}
          </View>
        ) : null}

        {/* Pledge modal */}
        {showPledge ? (
          <Pressable style={styles.modalOverlay} onPress={() => setShowPledge(false)}>
            <Pressable style={styles.modalCard} onPress={(e) => e.stopPropagation()}>
              <Text style={styles.modalTitle}>Express investment interest</Text>
              <Text style={styles.modalSub}>This is not a binding transaction. The creator will be notified.</Text>
              <Field label="Pledge amount (INR)">
                <TextInput testID="pledge-amount" value={pledgeAmt} onChangeText={setPledgeAmt} keyboardType="numeric" style={inputStyle} placeholder="50000" placeholderTextColor={colors.muted} />
              </Field>
              <Field label="Message (optional)">
                <TextInput testID="pledge-message" value={pledgeMsg} onChangeText={setPledgeMsg} multiline style={[inputStyle, { minHeight: 80, textAlignVertical: "top" }]} placeholder="I'd like to learn more about traction..." placeholderTextColor={colors.muted} />
              </Field>
              <PrimaryButton testID="pledge-submit" label="Send pledge" onPress={pledge} loading={busy === "pledge"} />
            </Pressable>
          </Pressable>
        ) : null}

        {showInquiry ? (
          <Pressable style={styles.modalOverlay} onPress={() => setShowInquiry(false)}>
            <Pressable style={styles.modalCard} onPress={(e) => e.stopPropagation()}>
              <Text style={styles.modalTitle}>Message {item.creator_name}</Text>
              <Field label="Your message">
                <TextInput testID="inquiry-body" value={inquiry} onChangeText={setInquiry} multiline style={[inputStyle, { minHeight: 100, textAlignVertical: "top" }]} placeholder="Hi! Interested in your project..." placeholderTextColor={colors.muted} />
              </Field>
              <PrimaryButton testID="inquiry-send" label="Send" onPress={sendInquiry} />
            </Pressable>
          </Pressable>
        ) : null}

        {toast ? (
          <View style={styles.toast} testID="toast"><Text style={styles.toastText}>{toast}</Text></View>
        ) : null}
      </KeyboardAvoidingView>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.statCard}>
      <Text style={styles.statVal}>{value}</Text>
      <Text style={styles.statLab}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  cover: { width: "100%", height: 320 },
  coverGrad: { flex: 1, justifyContent: "space-between" },
  topBar: { flexDirection: "row", justifyContent: "space-between", padding: spacing.lg },
  iconBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: "rgba(0,0,0,0.4)", alignItems: "center", justifyContent: "center" },
  coverContent: { padding: spacing.lg },
  pill: { backgroundColor: "rgba(255,255,255,0.2)", paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.sm },
  pillText: { color: "#fff", fontSize: font.sizes.xs, fontWeight: "500" },
  coverTitle: { color: "#fff", fontSize: 28, fontWeight: "500", letterSpacing: -0.5 },
  coverTag: { color: "rgba(255,255,255,0.9)", fontSize: font.sizes.lg, marginTop: 4 },
  body: { padding: spacing.lg, gap: spacing.md },
  creatorRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingBottom: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.divider },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.brandTertiary, alignItems: "center", justifyContent: "center" },
  avatarText: { color: colors.onBrandTertiary, fontSize: font.sizes.lg, fontWeight: "500" },
  creatorName: { color: colors.onSurface, fontSize: font.sizes.lg, fontWeight: "500" },
  creatorMeta: { color: colors.muted, fontSize: font.sizes.sm },
  tagsWrap: { flexDirection: "row", flexWrap: "wrap", gap: 4 },
  section: { color: colors.onSurface, fontSize: font.sizes.xl, fontWeight: "500", marginTop: spacing.md },
  body2: { color: colors.onSurfaceSecondary, fontSize: font.sizes.lg, lineHeight: 22 },
  statsRow: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.sm },
  statCard: { flex: 1, padding: spacing.md, backgroundColor: colors.surfaceSecondary, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  statVal: { color: colors.onSurface, fontSize: font.sizes.xl, fontWeight: "500" },
  statLab: { color: colors.muted, fontSize: font.sizes.sm },
  link: { color: colors.brandPrimary, fontSize: font.sizes.base },
  accessBox: { padding: spacing.md, backgroundColor: colors.brandTertiary, borderRadius: radius.md },
  accessText: { color: colors.onBrandTertiary, fontSize: font.sizes.base, lineHeight: 20 },
  lockedBox: { flexDirection: "row", alignItems: "center", gap: spacing.sm, padding: spacing.md, backgroundColor: colors.surfaceTertiary, borderRadius: radius.md },
  lockedText: { color: colors.muted, fontSize: font.sizes.base, flex: 1 },
  inquiryBtn: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingVertical: spacing.md, justifyContent: "center", borderWidth: 1, borderColor: colors.borderStrong, borderRadius: radius.md, marginTop: spacing.md },
  inquiryText: { color: colors.brandPrimary, fontSize: font.sizes.lg, fontWeight: "500" },
  disclaimer: { color: colors.muted, fontSize: font.sizes.sm, marginTop: spacing.lg, fontStyle: "italic" },
  stickyBar: { position: "absolute", bottom: 0, left: 0, right: 0, padding: spacing.md, paddingBottom: spacing.xl, backgroundColor: colors.surfaceSecondary, borderTopWidth: 1, borderTopColor: colors.border, flexDirection: "row", gap: spacing.sm },
  modalOverlay: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.5)", alignItems: "center", justifyContent: "center", padding: spacing.lg },
  modalCard: { width: "100%", maxWidth: 480, backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.xl },
  modalTitle: { fontSize: font.sizes.xl, color: colors.onSurface, fontWeight: "500", marginBottom: spacing.xs },
  modalSub: { fontSize: font.sizes.sm, color: colors.muted, marginBottom: spacing.lg },
  toast: { position: "absolute", bottom: 110, left: spacing.lg, right: spacing.lg, padding: spacing.md, backgroundColor: colors.surfaceInverse, borderRadius: radius.md, alignItems: "center" },
  toastText: { color: colors.onSurfaceInverse, fontSize: font.sizes.base },
});
