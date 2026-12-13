const DROP_PATH =
  "M16 2.6 C16 2.6 25.2 13.6 25.2 20.2 A9.2 9.2 0 0 1 6.8 20.2 C6.8 13.6 16 2.6 16 2.6 Z";

const INK = "#101a16";
const MINT = "#0b9d68";
const PAPER = "#f7f4ec";

type CairMarkProps = {
  /** Rendered size in pixels. The mark is square. */
  size?: number;
  /** `ink` for light surfaces, `paper` for the dark app icon. */
  tone?: "ink" | "paper";
  /** Give the mark an accessible name; omit it when a wordmark sits beside it. */
  title?: string;
  className?: string;
  /** Unique per page when two marks render at once. */
  id?: string;
};

/**
 * The Cair mark: a single drop of money with the funded level showing through it.
 * The level is a hard-stop gradient rather than a clipped rect, so the edges stay
 * crisp at every size and the mark is one path.
 */
export function CairMark({
  size = 26,
  tone = "ink",
  title,
  className,
  id = "cair-mark",
}: CairMarkProps) {
  const body = tone === "paper" ? PAPER : INK;
  const gradientId = `${id}-${tone}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      className={className}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      {title ? <title>{title}</title> : null}
      <defs>
        <linearGradient
          id={gradientId}
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="15.2"
          x2="0"
          y2="19.4"
        >
          <stop offset="0" stopColor={body} />
          <stop offset="0" stopColor={MINT} />
          <stop offset="1" stopColor={MINT} />
          <stop offset="1" stopColor={body} />
        </linearGradient>
      </defs>
      <path d={DROP_PATH} fill={`url(#${gradientId})`} />
    </svg>
  );
}
