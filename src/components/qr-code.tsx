import QRCode from "qrcode";

/**
 * Server-rendered QR code as inline SVG. Dark modules on white with a quiet zone, which
 * phone cameras read most reliably (inverted, light-on-dark codes often fail).
 */
export async function QrCode({ value, label, className = "" }: { value: string; label: string; className?: string }) {
  const svg = await QRCode.toString(value, {
    type: "svg",
    errorCorrectionLevel: "M",
    margin: 2,
    color: { dark: "#0d1f1a", light: "#ffffff" },
  });
  // The SVG contains only the generated module paths (no user text), so inlining it is safe.
  return <div role="img" aria-label={label} className={className} dangerouslySetInnerHTML={{ __html: svg }} />;
}
