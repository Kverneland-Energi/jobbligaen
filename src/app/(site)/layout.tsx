import Link from "next/link";
import { Logo } from "@/components/logo";

const nav = [
  { href: "/", label: "Tabell" },
  { href: "/deltakere", label: "Deltakere" },
  { href: "/bli-med", label: "Bli med" },
  { href: "/sesong", label: "Tidligere år" },
  { href: "/tv", label: "TV-visning" },
  { href: "/qr", label: "QR-kode" },
];

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="site-shell mx-auto flex min-h-[calc(100dvh-2rem)] max-w-5xl flex-col px-4">
      <header className="site-header flex flex-wrap items-center justify-between gap-3 py-5">
        <Link href="/" className="flex items-center gap-3 font-display text-2xl font-extrabold tracking-tight">
          <Logo height={52} className="site-logo" />
          <span className="site-brand border-l border-line pl-3">Jobbligaen</span>
        </Link>
        <nav className="site-nav flex flex-wrap gap-1 text-sm">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="rounded-md px-2.5 py-1.5 text-muted hover:bg-pine hover:text-snow">
              {n.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="site-main flex-1 pb-12">{children}</main>
      <footer className="site-footer border-t border-line py-4 text-xs text-muted">
        <Link href="/admin" className="hover:text-snow">Admin</Link>
      </footer>
    </div>
  );
}
