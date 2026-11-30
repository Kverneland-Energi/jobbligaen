// Client-only: imported by the client component EntryForm (uses hooks and callbacks).
import { useId, useMemo, useRef, useState } from "react";

export type ComboboxOption = {
  id: number;
  name: string;
  /** Shown greyed out and cannot be chosen, with this reason (e.g. "valgt som 4×"). */
  disabledReason?: string;
};

type Props = {
  /** Name of the hidden input that carries the selected id in the form. */
  name: string;
  label: string;
  options: ComboboxOption[];
  value: number | null;
  onChange: (id: number | null) => void;
  placeholder?: string;
};

/** Lower-case and strip accents, so "a" also finds "å" and "o" also finds "ó". */
function normalize(s: string) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

/**
 * Searchable select (ARIA combobox pattern). Typing narrows the list; arrow keys move,
 * Enter picks, Escape closes. The chosen id is submitted through a hidden input.
 */
export function Combobox({ name, label, options, value, onChange, placeholder = "Skriv for å søke…" }: Props) {
  const id = useId();
  const listId = `${id}-list`;
  const selected = options.find((o) => o.id === value) ?? null;

  const [query, setQuery] = useState(selected?.name ?? "");
  const [open, setOpen] = useState(false);
  // null = highlight the first selectable match (recomputed whenever the list changes).
  const [activeIndex, setActive] = useState<number | null>(null);
  const listRef = useRef<HTMLUListElement>(null);

  // While the text still shows the chosen name, list everything; otherwise filter.
  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    if (!q || (selected && query === selected.name)) return options;
    const starts: ComboboxOption[] = [];
    const contains: ComboboxOption[] = [];
    for (const o of options) {
      const n = normalize(o.name);
      if (n.startsWith(q) || n.split(/[\s-]+/).some((w) => w.startsWith(q))) starts.push(o);
      else if (n.includes(q)) contains.push(o);
    }
    return [...starts, ...contains];
  }, [query, options, selected]);

  const firstEnabled = (list: ComboboxOption[]) => Math.max(0, list.findIndex((o) => !o.disabledReason));
  const active = activeIndex ?? firstEnabled(filtered);

  function choose(o: ComboboxOption) {
    if (o.disabledReason) return;
    onChange(o.id);
    setQuery(o.name);
    setOpen(false);
  }

  function move(delta: number) {
    if (!open) setOpen(true);
    if (filtered.length === 0) return;
    let i = active;
    for (let step = 0; step < filtered.length; step++) {
      i = (i + delta + filtered.length) % filtered.length;
      if (!filtered[i].disabledReason) break;
    }
    setActive(i);
    listRef.current?.children[i]?.scrollIntoView({ block: "nearest" });
  }

  /** On leaving the field: accept an exact (or single) match, otherwise restore the last choice. */
  function commit() {
    setOpen(false);
    const q = normalize(query.trim());
    if (!q) {
      onChange(null);
      setQuery("");
      return;
    }
    const enabled = filtered.filter((o) => !o.disabledReason);
    const exact = enabled.find((o) => normalize(o.name) === q);
    const match = exact ?? (enabled.length === 1 ? enabled[0] : null);
    if (match) choose(match);
    else setQuery(selected?.name ?? "");
  }

  return (
    <div className="relative w-full">
      <input type="hidden" name={name} value={value ?? ""} />
      <div className="relative">
        <input
          id={id}
          type="text"
          role="combobox"
          aria-label={label}
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && filtered[active] ? `${id}-opt-${filtered[active].id}` : undefined}
          autoComplete="off"
          spellCheck={false}
          placeholder={placeholder}
          value={query}
          className="field pr-16"
          onFocus={(e) => {
            e.target.select();
            setOpen(true);
            const current = filtered.findIndex((o) => o.id === value);
            setActive(current >= 0 ? current : null);
          }}
          onClick={() => setOpen(true)}
          onChange={(e) => {
            const next = e.target.value;
            setQuery(next);
            setOpen(true);
            setActive(null);
          }}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              move(1);
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              move(-1);
            } else if (e.key === "Enter") {
              if (open && filtered[active]) {
                e.preventDefault(); // pick, don't submit the form
                choose(filtered[active]);
              }
            } else if (e.key === "Escape") {
              setOpen(false);
              setQuery(selected?.name ?? "");
            }
          }}
        />
        {query && (
          <button
            type="button"
            tabIndex={-1}
            aria-label={`Fjern valget i ${label}`}
            className="absolute right-9 top-1/2 -translate-y-1/2 rounded px-1.5 text-lg leading-none text-muted hover:text-snow"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              onChange(null);
              setQuery("");
              setOpen(true);
              setActive(null);
            }}
          >
            ×
          </button>
        )}
        <span aria-hidden className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted">
          ▼
        </span>
      </div>

      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label={label}
          className="absolute z-30 mt-1 max-h-64 w-full overflow-auto rounded-lg border border-line bg-night py-1 shadow-xl shadow-black/40"
        >
          {filtered.length === 0 && <li className="px-3 py-2 text-sm text-muted">Ingen nisser passer «{query}»</li>}
          {filtered.map((o, i) => (
            <li
              key={o.id}
              id={`${id}-opt-${o.id}`}
              role="option"
              aria-selected={o.id === value}
              aria-disabled={!!o.disabledReason}
              // mousedown keeps focus in the input so blur doesn't fire before the click.
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(o)}
              onMouseEnter={() => !o.disabledReason && setActive(i)}
              className={`flex cursor-pointer items-center justify-between gap-3 px-3 py-2 ${
                o.disabledReason ? "cursor-not-allowed text-muted/60" : i === active ? "bg-pine-2 text-snow" : "text-snow"
              }`}
            >
              <span>
                <Highlight text={o.name} query={selected && query === selected.name ? "" : query} />
              </span>
              {o.disabledReason ? (
                <span className="text-xs">{o.disabledReason}</span>
              ) : (
                o.id === value && <span className="text-xs text-gold">Valgt</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Bolds the part of the name that matches what was typed. */
function Highlight({ text, query }: { text: string; query: string }) {
  const q = normalize(query.trim());
  if (!q) return <>{text}</>;
  const at = normalize(text).indexOf(q);
  if (at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <mark className="bg-transparent font-bold text-gold">{text.slice(at, at + q.length)}</mark>
      {text.slice(at + q.length)}
    </>
  );
}
