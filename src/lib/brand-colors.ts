export const DEFAULT_BRAND_PRIMARY = "#ff3c00";

export function normalizeBrandPrimary(value: unknown): string {
  return typeof value === "string" && /^#[\da-f]{6}$/i.test(value) ? value.toLowerCase() : DEFAULT_BRAND_PRIMARY;
}

export function brandColorProperties(value: unknown) {
  const primary = normalizeBrandPrimary(value);
  const channels = [1, 3, 5].map((start) => parseInt(primary.slice(start, start + 2), 16));
  const linear = channels.map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
  });
  const luminance = linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
  return {
    "--brand-primary": primary,
    "--brand-rgb": channels.join(" "),
    "--brand-foreground": primary === DEFAULT_BRAND_PRIMARY ? "#ffffff" : luminance > 0.179 ? "#0b0b0b" : "#ffffff",
  };
}
