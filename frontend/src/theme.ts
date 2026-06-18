export const colors = {
  surface: "#F8F9FA",
  onSurface: "#1A1D20",
  surfaceSecondary: "#FFFFFF",
  onSurfaceSecondary: "#343A40",
  surfaceTertiary: "#F1F3F5",
  onSurfaceTertiary: "#495057",
  surfaceInverse: "#212529",
  onSurfaceInverse: "#F8F9FA",
  brand: "#0D3B2E",
  brandPrimary: "#1B493C",
  onBrandPrimary: "#FFFFFF",
  brandSecondary: "#A3B899",
  onBrandSecondary: "#0D3B2E",
  brandTertiary: "#E2EAE0",
  onBrandTertiary: "#1B493C",
  success: "#2B8A3E",
  warning: "#E67700",
  error: "#C92A2A",
  info: "#495057",
  border: "#E9ECEF",
  borderStrong: "#CED4DA",
  divider: "#E9ECEF",
  muted: "#6C757D",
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
  md: 12,
  lg: 20,
  pill: 999,
};

export const font = {
  family: "System",
  weights: {
    regular: "400" as const,
    medium: "500" as const,
    semibold: "500" as const, // capped at 500 per design
  },
  sizes: {
    xs: 11,
    sm: 12,
    base: 14,
    md: 15,
    lg: 16,
    xl: 20,
    xxl: 24,
    xxxl: 30,
  },
};

export const CATEGORIES = ["AI/ML", "Web Dev", "IoT", "Robotics", "Mobile", "Hardware", "Other"] as const;
export const STAGES = ["Idea", "Prototype", "Built & Working", "Looking for Funding"] as const;
