import React from "react";
import { View, Text, Pressable, StyleSheet, ViewStyle, ActivityIndicator } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { colors, spacing, radius, font, glow } from "./theme";

export function PrimaryButton({
  label,
  onPress,
  loading,
  disabled,
  testID,
  variant = "primary",
  style,
  glowing,
}: {
  label: string;
  onPress?: () => void;
  loading?: boolean;
  disabled?: boolean;
  testID?: string;
  variant?: "primary" | "secondary" | "outline" | "ghost";
  style?: ViewStyle;
  glowing?: boolean;
}) {
  const isDisabled = disabled || loading;

  if (variant === "primary") {
    return (
      <Pressable
        onPress={onPress}
        disabled={isDisabled}
        testID={testID}
        style={({ pressed }) => [
          styles.btnWrap,
          glowing && glow,
          pressed && { transform: [{ scale: 0.98 }] },
          isDisabled && { opacity: 0.5 },
          style,
        ]}
      >
        <LinearGradient
          colors={[colors.brand, colors.brandStrong]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.btnGrad}
        >
          {loading ? (
            <ActivityIndicator color={colors.onBrandPrimary} />
          ) : (
            <Text style={[styles.btnText, { color: colors.onBrandPrimary }]}>{label}</Text>
          )}
        </LinearGradient>
      </Pressable>
    );
  }

  const v =
    variant === "secondary"
      ? { bg: colors.surfaceTertiary, fg: colors.onSurface, border: colors.borderStrong }
      : variant === "ghost"
      ? { bg: "transparent", fg: colors.onSurfaceSecondary, border: "transparent" }
      : { bg: "transparent", fg: colors.brand, border: colors.borderStrong };

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      testID={testID}
      style={({ pressed }) => [
        styles.btn,
        { backgroundColor: v.bg, borderColor: v.border, borderWidth: 1 },
        pressed && { transform: [{ scale: 0.98 }] },
        isDisabled && { opacity: 0.5 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={v.fg} />
      ) : (
        <Text style={[styles.btnText, { color: v.fg }]}>{label}</Text>
      )}
    </Pressable>
  );
}

export function Chip({
  label,
  active,
  onPress,
  testID,
}: {
  label: string;
  active?: boolean;
  onPress?: () => void;
  testID?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        styles.chip,
        active && {
          backgroundColor: colors.brandSoft,
          borderColor: colors.brand,
        },
        pressed && { opacity: 0.85 },
      ]}
    >
      <Text style={[styles.chipText, active && { color: colors.brand }]}>{label}</Text>
    </Pressable>
  );
}

export function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <View style={{ marginBottom: spacing.lg }}>
      <Text style={styles.fieldLabel}>{label}</Text>
      {children}
      {hint ? <Text style={styles.fieldHint}>{hint}</Text> : null}
    </View>
  );
}

export function Tag({ label }: { label: string }) {
  return (
    <View style={styles.tag}>
      <Text style={styles.tagText}>{label}</Text>
    </View>
  );
}

export function VerifiedBadge({ label = "VERIFIED" }: { label?: string }) {
  return (
    <View style={styles.badge}>
      <Text style={styles.badgeText}>{label}</Text>
    </View>
  );
}

export function Section({ title, children, right }: { title: string; children?: React.ReactNode; right?: React.ReactNode }) {
  return (
    <View style={{ marginBottom: spacing.xl }}>
      <View style={styles.sectionHead}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {right}
      </View>
      {children}
    </View>
  );
}

export function EmptyState({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyDot} />
      <Text style={styles.emptyTitle}>{title}</Text>
      {subtitle ? <Text style={styles.emptySub}>{subtitle}</Text> : null}
      {action}
    </View>
  );
}

export function GridBackdrop() {
  // Subtle radial / linear gradient that fakes a glowing grid horizon.
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFillObject}>
      <LinearGradient
        colors={["rgba(34,224,140,0.08)", "transparent"]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFillObject}
      />
      <LinearGradient
        colors={["transparent", "rgba(124,255,179,0.06)"]}
        start={{ x: 0, y: 1 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFillObject}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  btnWrap: { borderRadius: radius.md, overflow: "hidden" },
  btnGrad: {
    minHeight: 52,
    paddingHorizontal: spacing.lg,
    alignItems: "center",
    justifyContent: "center",
  },
  btn: {
    minHeight: 52,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  btnText: {
    fontSize: font.sizes.lg,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
  chip: {
    flexShrink: 0,
    height: 36,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceTertiary,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  chipText: {
    color: colors.onSurfaceSecondary,
    fontSize: font.sizes.base,
    fontWeight: "500",
    letterSpacing: 0.2,
  },
  fieldLabel: {
    fontSize: font.sizes.xs,
    color: colors.muted,
    marginBottom: spacing.xs,
    fontWeight: "500",
    letterSpacing: 1.2,
    textTransform: "uppercase",
  },
  fieldHint: {
    fontSize: font.sizes.xs,
    color: colors.muted,
    marginTop: spacing.xs,
  },
  tag: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    backgroundColor: colors.surfaceTertiary,
    borderRadius: radius.sm,
    marginRight: spacing.xs,
    marginBottom: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tagText: {
    color: colors.onSurfaceSecondary,
    fontSize: font.sizes.xs,
    fontWeight: "500",
    letterSpacing: 0.3,
  },
  badge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    backgroundColor: colors.brandSoft,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.brand,
  },
  badgeText: {
    color: colors.brand,
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 1,
  },
  sectionHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontSize: font.sizes.xl,
    color: colors.onSurface,
    fontWeight: "700",
    letterSpacing: -0.3,
  },
  empty: {
    alignItems: "center",
    paddingVertical: spacing.xxxl,
    paddingHorizontal: spacing.xl,
  },
  emptyDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.brand,
    marginBottom: spacing.md,
    shadowColor: colors.brand,
    shadowOpacity: 0.8,
    shadowRadius: 8,
  },
  emptyTitle: {
    fontSize: font.sizes.lg,
    color: colors.onSurface,
    fontWeight: "600",
    marginBottom: spacing.xs,
    textAlign: "center",
  },
  emptySub: {
    fontSize: font.sizes.base,
    color: colors.muted,
    textAlign: "center",
    marginBottom: spacing.lg,
  },
});

export const inputStyle = {
  borderWidth: 1,
  borderColor: colors.borderStrong,
  borderRadius: radius.md,
  paddingHorizontal: spacing.lg,
  paddingVertical: 14,
  fontSize: font.sizes.lg,
  color: colors.onSurface,
  backgroundColor: colors.surfaceSecondary,
};
