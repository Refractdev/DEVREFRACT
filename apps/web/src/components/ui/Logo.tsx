type Props = {
  variant?: "mark" | "full";
  /** Rendered height in pixels. */
  size?: number;
  className?: string;
};

const SRC = {
  mark: "/brand/refract-mark.png",
  full: "/brand/refract-wordmark.png",
} as const;

/** Intrinsic aspect ratios (width / height) of the PNGs in /public/brand. */
const ASPECT = {
  mark: 166 / 170,
  full: 780 / 212,
} as const;

/** DevRefract brand logo. White assets for the dark theme. */
export function Logo({ variant = "mark", size = 20, className }: Props) {
  const classes = ["logo", `logo-${variant}`, className]
    .filter(Boolean)
    .join(" ");
  const width = Math.round(size * ASPECT[variant]);
  return (
    <img
      src={SRC[variant]}
      alt="DevRefract"
      width={width}
      height={size}
      className={classes}
      draggable={false}
    />
  );
}
