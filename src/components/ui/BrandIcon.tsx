export const DEFAULT_BRAND_ICON_PATH = "/images/pastcraft-icon.png";

interface BrandIconProps {
  logoUrl?: string | null;
  alt?: string;
  className?: string;
}

/**
 * Renders the PastCraft brand emblem from `/assets/PastCraft Profile.png`
 * (copied to `public/images/pastcraft-icon.png`) or an admin-configured custom URL.
 */
export function BrandIcon({
  logoUrl,
  alt = "PastCraft logo",
  className = "",
}: BrandIconProps) {
  const src = logoUrl?.trim() || DEFAULT_BRAND_ICON_PATH;
  const classes = [
    "h-9 w-9 shrink-0 rounded-lg border border-sky-400/35 bg-[#040406] object-cover shadow-[0_0_20px_rgba(56,189,248,0.18)]",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} className={classes} />
  );
}
