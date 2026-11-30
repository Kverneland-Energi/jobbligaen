"use client";

import Link from "next/link";
import { Logo } from "@/components/logo";
import { useActionState } from "react";
import { login } from "./actions";

export default function LoginPage() {
  const [error, action, pending] = useActionState(login, null);
  return (
    <main className="mx-auto flex min-h-[calc(100dvh-2rem)] max-w-sm flex-col justify-center px-4">
      <Logo height={64} className="mx-auto mb-6" />
      <form action={action} className="card space-y-4 p-6">
        <h1 className="font-display text-2xl font-extrabold">Admin</h1>
        <div>
          <label htmlFor="password" className="label">Passord</label>
          <input id="password" name="password" type="password" required autoFocus className="field" />
        </div>
        {error && <p className="text-sm text-berry" role="alert">{error}</p>}
        <button className="btn w-full" disabled={pending}>Logg inn</button>
      </form>
      <Link href="/" className="mt-4 text-center text-sm text-muted hover:text-snow">← Til tabellen</Link>
    </main>
  );
}
