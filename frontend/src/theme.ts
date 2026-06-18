// Nexora — Futuristic dark theme
// Deep midnight surfaces with electric mint accents. No blue/purple.
export const colors = {
  // Base surfaces (dark)
  surface: "#070A0A",          // app background — near-black with green tint
  surfaceAlt: "#0B1110",       // slightly raised
  surfaceSecondary: "#101816", // card surface
  surfaceTertiary: "#16201D",  // raised card / chips
  surfaceElevated: "#1B2724",  // most elevated panels

  onSurface: "#EAF2EC",        // primary text on dark
  onSurfaceSecondary: "#C9D5CE",
  onSurfaceTertiary: "#8FA098",
  muted: "#5F7068",

  // Brand
  brand: "#7CFFB3",            // electric mint accent
  brandStrong: "#22E08C",      // saturated green
  brandPrimary: "#22E08C",     // primary CTA
  onBrandPrimary: "#0A1A12",   // text on brand
  brandSoft: "#0F2A20",        // brand background tint
  brandSoftAlt: "#15392B",
  onBrandSoft: "#7CFFB3",

  // Inverse (light surfaces where needed)
  surfaceInverse: "#F4F8F5",
  onSurfaceInverse: "#070A0A",

  // Status
  success: "#22E08C",
  warning: "#FFB347",
  error: "#FF6B6B",
  info: "#9AAFA6",

  // Lines
  border: "#1C2826",
  borderStrong: "#27332F",
  divider: "#141E1B",

  // Glow / overlay
  glow: "rgba(124,255,179,0.25)",
  glowStrong: "rgba(124,255,179,0.45)",
  scrim: "rgba(0,0,0,0.55)",
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
};

export const radius = {
  sm: 6,
  md: 14,
  lg: 22,
  xl: 28,
  pill: 999,
};

export const font = {
  family: "System",
  mono: "Menlo",
  weights: {
    regular: "400" as const,
    medium: "500" as const,
    bold: "700" as const,
  },
  sizes: {
    xs: 11,
    sm: 12,
    base: 14,
    md: 15,
    lg: 16,
    xl: 20,
    xxl: 26,
    xxxl: 36,
  },
};

export const glow = {
  shadowColor: colors.brand,
  shadowOpacity: 0.45,
  shadowRadius: 16,
  shadowOffset: { width: 0, height: 0 },
  elevation: 8,
};

export const CATEGORIES = ["AI/ML", "Web Dev", "IoT", "Robotics", "Mobile", "Hardware", "Other"] as const;
export const STAGES = ["Idea", "Prototype", "Built & Working", "Looking for Funding"] as const;
