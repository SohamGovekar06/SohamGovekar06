import React from "react";
import { View, Text, Pressable, StyleSheet, ViewStyle, TextStyle, ActivityIndicator } from "react-native";
import { colors, spacing, radius, font } from "./theme";

export function PrimaryButton({
  label,
  onPress,
  loading,
  disabled,
  testID,
  variant = "primary",
  style,
}: {
  label: string;
  onPress?: () => void;
  loading?: boolean;
  disabled?: boolean;
  testID?: string;
  variant?: "primary" | "secondary" | "outline";
  style?: ViewStyle;
}) {
  const isDisabled = disabled || loading;
  const v =
    variant === "primary"
      ? { bg: colors.brandPrimary, fg: colors.onBrandPrimary, border: "transparent" as const }
      : variant === "secondary"
      ? { bg: colors.brandTertiary, fg: colors.onBrandTertiary, border: "transparent" as const }
      : { bg: "transparent", fg: colors.brandPrimary, border: colors.borderStrong as any };
  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      testID={testID}
      style={({ pressed }) => [
        styles.btn,
        { backgroundColor: v.bg, borderColor: v.border, borderWidth: variant === "outline" ? 1 : 0 },
        pressed && { opacity: 0.85 },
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
      style={[
        styles.chip,
        active && { backgroundColor: colors.brandPrimary, borderColor: colors.brandPrimary },
      ]}
    >
      <Text style={[styles.chipText, active && { color: colors.onBrandPrimary }]}>{label}</Text>
    </Pressable>
  );
}

export function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: React.ReactNode;
  hint?: string;
}) {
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

export function VerifiedBadge({ label = "Verified" }: { label?: string }) {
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
      <Text style={styles.emptyTitle}>{title}</Text>
      {subtitle ? <Text style={styles.emptySub}>{subtitle}</Text> : null}
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  btn: {
    minHeight: 50,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  btnText: {
    fontSize: font.sizes.lg,
    fontWeight: "500",
  },
  chip: {
    flexShrink: 0,
    height: 36,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  chipText: {
    color: colors.onSurfaceSecondary,
    fontSize: font.sizes.base,
    fontWeight: "500",
  },
  fieldLabel: {
    fontSize: font.sizes.sm,
    color: colors.onSurfaceTertiary,
    marginBottom: spacing.xs,
    fontWeight: "500",
  },
  fieldHint: {
    fontSize: font.sizes.xs,
    color: colors.muted,
    marginTop: spacing.xs,
  },
  tag: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    backgroundColor: colors.brandTertiary,
    borderRadius: radius.sm,
    marginRight: spacing.xs,
    marginBottom: spacing.xs,
  },
  tagText: {
    color: colors.onBrandTertiary,
    fontSize: font.sizes.xs,
    fontWeight: "500",
  },
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    backgroundColor: colors.brandPrimary,
    borderRadius: radius.sm,
  },
  badgeText: {
    color: colors.onBrandPrimary,
    fontSize: font.sizes.xs,
    fontWeight: "500",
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
    fontWeight: "500",
  },
  empty: {
    alignItems: "center",
    paddingVertical: spacing.xxxl,
    paddingHorizontal: spacing.xl,
  },
  emptyTitle: {
    fontSize: font.sizes.lg,
    color: colors.onSurface,
    fontWeight: "500",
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
  paddingVertical: 12,
  fontSize: font.sizes.lg,
  color: colors.onSurface,
  backgroundColor: colors.surfaceSecondary,
};
