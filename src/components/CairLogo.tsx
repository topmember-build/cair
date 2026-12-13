import { CairMark } from "./CairMark";

/** Mark plus wordmark, for the top of every screen. */
export function CairLogo({ size = 26 }: { size?: number }) {
  return (
    <>
      <CairMark size={size} id="cair-nav" />
      <span className="brand-word">cair</span>
    </>
  );
}
