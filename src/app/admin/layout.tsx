import Link from "next/link";
import { Logo } from "@/components/logo";
import { isAdmin } from "@/lib/admin";
import { logout } from "./login/actions";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const loggedIn = await isAdmin();
  return (
    <div className="mx-auto max-w-5xl px-4">
      {loggedIn && (
        <header className="flex flex-wrap items-center justify-between gap-3 py-5">
          <Link href="/admin" className="flex items-center gap-3 font-display text-2xl font-extrabold">
            <Logo height={40} />
            <span className="border-l border-line pl-3">
              Jobbligaen <span className="text-gold">admin</span>
            </span>
          </Link>
          <div className="flex gap-2">
            <Link href="/" className="btn-ghost">Til tabellen</Link>
            <form action={logout}><button className="btn-ghost">Logg ut</button></form>
          </div>
        </header>
      )}
      <div className="pb-16">{children}</div>
    </div>
  );
}
