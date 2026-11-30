"use client";

import { startTransition, useActionState, useState } from "react";
import { Combobox } from "./combobox";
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
  const [picks, setPicks] = useState<(number | null)[]>(
    multipliers.map((_, i) => initial?.picks[i] ?? null),
  );
  const [pickError, setPickError] = useState<string | null>(null);

  return (
    <form
      className="space-y-6"
      // Submitting via onSubmit (not the `action` prop) stops React from resetting the
      // fields after a validation error, so players do not lose what they typed.
      onSubmit={(e) => {
        e.preventDefault();
        // The comboboxes submit through hidden inputs, which the browser cannot mark as
        // required, so check for empty slots here (the server checks again).
        const missing = picks.findIndex((p) => p === null);
        if (missing >= 0) {
          setPickError(`Velg en nisse for ${multipliers[missing]}×.`);
          document.getElementById(`pick-slot-${missing}`)?.querySelector<HTMLInputElement>("input[role=combobox]")?.focus();
          return;
        }
        setPickError(null);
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
            <div key={i} id={`pick-slot-${i}`} className="flex items-center gap-3">
              <span className="w-10 shrink-0 text-center font-display text-xl font-extrabold text-gold">
                {m}×
              </span>
              <Combobox
                name={`pick_${i}`}
                label={`Valg ${i + 1} (${m}×)`}
                value={picks[i]}
                onChange={(id) => {
                  setPicks((prev) => prev.map((p, j) => (j === i ? id : p)));
                  setPickError(null);
                }}
                options={contestants.map((c) => {
                  const slot = picks.findIndex((p, j) => j !== i && p === c.id);
                  return {
                    id: c.id,
                    name: c.name,
                    disabledReason: slot >= 0 ? `valgt som ${multipliers[slot]}×` : undefined,
                  };
                })}
              />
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

      {pickError && (
        <p
          className="rounded-lg border border-berry bg-berry/15 p-3 text-sm"
          role="alert"
        >
          {pickError}
        </p>
      )}
      {state?.error && !pickError && (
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
