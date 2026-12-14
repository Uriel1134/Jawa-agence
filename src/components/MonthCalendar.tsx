import React, { useEffect, useMemo, useState } from "react";
import { dayKey } from "../lib/stage";

/* Calendrier mensuel : seuls les jours présents dans `counts` sont sélectionnables.
   Les clés de jour sont au format "AAAA-MM-JJ" (heure de Cotonou). */

const WEEK = ["lun", "mar", "mer", "jeu", "ven", "sam", "dim"];

const monthOf = (k: string) => k.slice(0, 7); // "AAAA-MM"
const shiftMonth = (m: string, n: number) => {
  const [y, mo] = m.split("-").map(Number);
  const d = new Date(Date.UTC(y, mo - 1 + n, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
};

type Variant = "rounded" | "sharp";

const styles: Record<Variant, { box: string; nav: string; cell: string; on: string; free: string; off: string; dot: string; dotOn: string }> = {
  rounded: {
    box: "rounded-2xl border border-gray-100 bg-white p-5 shadow-soft dark:border-white/10 dark:bg-white/5 sm:p-6",
    nav: "flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 transition hover:border-primary hover:text-primary disabled:pointer-events-none disabled:opacity-30 dark:border-white/15",
    cell: "relative flex aspect-square w-full flex-col items-center justify-center rounded-full text-sm font-semibold tabular-nums transition",
    on: "bg-primary text-white shadow-lg shadow-primary/30",
    free: "bg-primary/10 text-primary hover:bg-primary hover:text-white dark:bg-[#8C7DFF]/15 dark:text-[#B8AEFF] dark:hover:bg-primary dark:hover:text-white",
    off: "cursor-default text-gray-300 dark:text-white/20",
    dot: "bg-primary dark:bg-[#8C7DFF]",
    dotOn: "bg-white"
  },
  sharp: {
    box: "border border-ink/15 bg-white/[0.02] p-5 sm:p-6",
    nav: "flex h-9 w-9 items-center justify-center border border-ink/20 transition hover:border-primary-soft hover:text-primary-soft disabled:pointer-events-none disabled:opacity-25",
    cell: "relative flex aspect-square w-full flex-col items-center justify-center text-sm font-semibold tabular-nums transition",
    on: "bg-primary text-white",
    free: "bg-primary/15 text-primary-soft hover:bg-primary hover:text-white",
    off: "cursor-default text-ink/20",
    dot: "bg-primary-soft",
    dotOn: "bg-white"
  }
};

export const MonthCalendar: React.FC<{
  counts: Map<string, number>;
  value: string | null;
  onChange: (k: string) => void;
  variant?: Variant;
}> = ({ counts, value, onChange, variant = "rounded" }) => {
  const s = styles[variant];
  const keys = useMemo(() => Array.from(counts.keys()).sort(), [counts]);
  const first = keys[0] ? monthOf(keys[0]) : monthOf(dayKey(new Date().toISOString()));
  const last = keys.length ? monthOf(keys[keys.length - 1]) : first;
  const [month, setMonth] = useState(value ? monthOf(value) : first);

  useEffect(() => {
    if (value) setMonth(monthOf(value));
  }, [value]);

  const today = dayKey(new Date().toISOString());
  const [y, m] = month.split("-").map(Number);
  const offset = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
  const total = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const label = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, 1)));

  const cells: (string | null)[] = [
    ...Array(offset).fill(null),
    ...Array.from({ length: total }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`)
  ];

  return (
    <div className={s.box}>
      <div className="mb-5 flex items-center justify-between">
        <p className="text-lg font-bold capitalize">{label}</p>
        <div className="flex gap-2">
          <button type="button" aria-label="Mois précédent" className={s.nav} disabled={month <= first} onClick={() => setMonth(shiftMonth(month, -1))}>
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2}>
              <path d="M15 6l-6 6 6 6" />
            </svg>
          </button>
          <button type="button" aria-label="Mois suivant" className={s.nav} disabled={month >= last} onClick={() => setMonth(shiftMonth(month, 1))}>
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2}>
              <path d="M9 6l6 6-6 6" />
            </svg>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center sm:gap-1.5">
        {WEEK.map((w) => (
          <span key={w} className="pb-2 text-[11px] font-semibold uppercase tracking-wide opacity-50">
            {w}
          </span>
        ))}
        {cells.map((k, i) => {
          if (!k) return <span key={`e${i}`} />;
          const n = counts.get(k) || 0;
          const selected = k === value;
          const cls = selected ? s.on : n ? s.free : s.off;
          return (
            <button
              key={k}
              type="button"
              disabled={!n}
              onClick={() => onChange(k)}
              aria-pressed={selected}
              aria-label={n ? `${Number(k.slice(8))}, ${n} créneau${n > 1 ? "x" : ""} disponible${n > 1 ? "s" : ""}` : undefined}
              className={`${s.cell} ${cls}`}
            >
              {Number(k.slice(8))}
              {k === today && <span className={`absolute bottom-1.5 h-1 w-1 rounded-full ${selected ? s.dotOn : s.dot}`} />}
            </button>
          );
        })}
      </div>

      <div className="mt-5 flex items-center gap-4 text-xs opacity-60">
        <span className="flex items-center gap-2">
          <span className={`inline-block h-3 w-3 ${variant === "rounded" ? "rounded-full" : ""} ${variant === "rounded" ? "bg-primary/25 ring-1 ring-primary/40 dark:bg-[#8C7DFF]/30 dark:ring-[#8C7DFF]/50" : "bg-primary/30 ring-1 ring-primary-soft/50"}`} />
          Disponible
        </span>
        <span className="flex items-center gap-2">
          <span className={`inline-block h-3 w-3 ${variant === "rounded" ? "rounded-full" : ""} bg-primary`} />
          Sélectionné
        </span>
      </div>
    </div>
  );
};

export default MonthCalendar;
