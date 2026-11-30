"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

/** Shown once after a player first submits: their private edit link. */
export function SavedNotice({ editPath }: { editPath: string }) {
  const [url, setUrl] = useState(editPath);
  const [copied, setCopied] = useState(false);
  useEffect(() => setUrl(new URL(editPath, window.location.origin).toString()), [editPath]);

  return (
    <div className="card mb-6 space-y-4 border-gold/50 p-6" role="status">
      <h2 className="font-display text-2xl font-extrabold">Gjettene dine er lagret! 🎅</h2>
      <p>Med denne lenken kan du endre gjettene fram til fristen, også fra andre enheter. Ta vare på den.</p>
      <div className="flex flex-wrap gap-2">
        <input readOnly value={url} aria-label="Redigeringslenke" className="field flex-1 font-mono text-xs" onFocus={(e) => e.target.select()} />
        <button
          type="button"
          className="btn-ghost"
          onClick={async () => {
            await navigator.clipboard.writeText(url);
            setCopied(true);
          }}
        >
          {copied ? "Kopiert" : "Kopier"}
        </button>
      </div>
      <Link href="/" className="btn">Se tabellen</Link>
    </div>
  );
}
