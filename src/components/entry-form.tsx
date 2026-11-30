"use client";

import { startTransition, useActionState, useState } from "react";
import type { EntryFormState } from "@/lib/entries";

type Props = {
  action: (prev: EntryFormState, formData: FormData) => Promise<EntryFormState>;
  multipliers: number[];
  contestants: { id: number; name: string }[];
  sideBets: { id: number; question: string }[];
  initial?: {
    playerName: string;
    picks: number[];
    answers: Record<number, boolean>;
  };
  requireAllBets?: boolean;
  submitLabel?: string;
};

/** Shared pick form for players (/bli-med) and admins. */
export function EntryForm({
  action,
  multipliers,
  contestants,
  sideBets,
  initial,
  requireAllBets = true,
  submitLabel = "Lagre gjett",
}: Props) {
  const [state, formAction, pending] = useActionState(action, null);
  const [picks, setPicks] = useState<string[]>(
    multipliers.map((_, i) => String(initial?.picks[i] ?? "")),
  );

  return (
    <form
      className="space-y-6"
      // Submitting via onSubmit (not the `action` prop) stops React from resetting the
      // fields after a validation error, so players do not lose what they typed.
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        startTransition(() => formAction(formData));
      }}
    >
      <div className="card p-5">
        <label htmlFor="playerName" className="label">
          Navn
        </label>
        <input
          id="playerName"
          name="playerName"
          required
          maxLength={60}
          defaultValue={initial?.playerName}
          className="field"
          autoComplete="name"
        />
      </div>

      <fieldset className="card p-5">
        <legend className="px-1 font-semibold">
          Dine {multipliers.length} deltakere
        </legend>
        <p className="mb-4 text-sm text-muted">
          Den nissen du tror blir med lengst, setter du øverst. Den får høyest
          faktor. Poeng = faktor × antall luker nissen er med.
        </p>
        <div className="space-y-3">
          {multipliers.map((m, i) => (
            <div key={i} className="flex items-center gap-3">
              <span className="w-10 shrink-0 text-center font-display text-xl font-extrabold text-gold">
                {m}×
              </span>
              <select
                name={`pick_${i}`}
                required
                value={picks[i]}
                onChange={(e) =>
                  setPicks((prev) =>
                    prev.map((p, j) => (j === i ? e.target.value : p)),
                  )
                }
                className="field"
                aria-label={`Valg ${i + 1} (${m}×)`}
              >
                <option value="">Velg deltaker…</option>
                {contestants.map((c) => (
                  <option
                    key={c.id}
                    value={c.id}
                    disabled={
                      picks.includes(String(c.id)) && picks[i] !== String(c.id)
                    }
                  >
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      </fieldset>

      {sideBets.length > 0 && (
        <fieldset className="card p-5">
          <legend className="px-1 font-semibold">Sideveddemål</legend>
          <ul className="divide-y divide-line">
            {sideBets.map((b) => {
              const current = initial?.answers[b.id];
              return (
                <li
                  key={b.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <span>{b.question}</span>
                  <span className="flex gap-2">
                    {(["ja", "nei"] as const).map((v) => (
                      <label
                        key={v}
                        className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 has-[:checked]:border-gold has-[:checked]:bg-gold/15"
                      >
                        <input
                          type="radio"
                          name={`bet_${b.id}`}
                          value={v}
                          required={requireAllBets}
                          defaultChecked={
                            current !== undefined && current === (v === "ja")
                          }
                          className="accent-[var(--gold)]"
                        />
                        {v === "ja" ? "Ja" : "Nei"}
                      </label>
                    ))}
                  </span>
                </li>
              );
            })}
          </ul>
        </fieldset>
      )}

      {state?.error && (
        <p
          className="rounded-lg border border-berry bg-berry/15 p-3 text-sm"
          role="alert"
        >
          {state.error}
        </p>
      )}
      {state?.ok && (
        <p
          className="rounded-lg border border-gold bg-gold/15 p-3 text-sm"
          role="status"
        >
          Lagret.
        </p>
      )}

      <button className="btn w-full sm:w-auto" disabled={pending}>
        {pending ? "Lagrer…" : submitLabel}
      </button>
    </form>
  );
}
