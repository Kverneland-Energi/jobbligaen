import Image from "next/image";

/** Kverneland Energi santa logo (public/logo.svg, viewBox cropped to the artwork). Aspect ratio 8430:2405. */
export function Logo({ height = 40, className = "" }: { height?: number; className?: string }) {
  return (
    <Image
      src="/logo.svg"
      alt="Kverneland Energi"
      width={Math.round((height * 8430) / 2405)}
      height={height}
      priority
      unoptimized
      className={className}
    />
  );
}
