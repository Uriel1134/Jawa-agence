import React, { useEffect, useMemo, useState } from "react";
import { supabase } from "../../supabaseClient";
import { Booking, Slot, cotonouDate, dayKey, fmtDay, fmtFull, fmtTime, groupByDay } from "../../lib/stage";

const PUBLIC_URL = "https://www.jawa-agence.com/stage";
const WEEKDAYS = [
  { v: 1, l: "Lun" },
  { v: 2, l: "Mar" },
  { v: 3, l: "Mer" },
  { v: 4, l: "Jeu" },
  { v: 5, l: "Ven" },
  { v: 6, l: "Sam" },
  { v: 0, l: "Dim" }
];

const card = "rounded-2xl bg-white dark:bg-white/5 shadow-sm border border-gray-100 dark:border-white/10";
const inputCls =
  "mt-1 w-full rounded-lg border border-gray-200 dark:border-white/10 bg-white dark:bg-black/20 px-3 py-2 text-sm text-gray-900 dark:text-white outline-none focus:border-primary";
const lbl = "text-xs font-semibold text-gray-500 dark:text-white/60";

const today = () => dayKey(new Date().toISOString());
const addDays = (k: string, n: number) => {
  const d = new Date(`${k}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

const InternshipManager: React.FC = () => {
  const [slots, setSlots] = useState<Slot[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const [gen, setGen] = useState({
    from: addDays(today(), 1),
    to: addDays(today(), 7),
    days: [1, 2, 3, 4, 5],
    start: "09:00",
    end: "12:00",
    duration: 30,
    location: "Bureaux JAWA, Cotonou"
  });

  const load = async () => {
    setLoading(true);
    const since = new Date(Date.now() - 30 * 86400000).toISOString();
    const [s, b] = await Promise.all([
      supabase.from("internship_slots").select("*").gt("starts_at", new Date().toISOString()).order("starts_at"),
      supabase
        .from("internship_bookings")
        .select("*, slot:internship_slots(*)")
        .eq("status", "confirmed")
        .gt("created_at", since)
        .order("created_at", { ascending: false })
    ]);
    if (s.error || b.error) setMsg("Impossible de charger les données. Le script stage_schema.sql a-t-il été exécuté dans Supabase ?");
    setSlots((s.data as Slot[]) || []);
    const list = ((b.data as Booking[]) || []).sort(
      (x, y) => new Date(x.slot?.starts_at || 0).getTime() - new Date(y.slot?.starts_at || 0).getTime()
    );
    setBookings(list);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const preview = useMemo(() => {
    const out: Date[] = [];
    if (!gen.from || !gen.to || gen.from > gen.to || gen.start >= gen.end) return out;
    for (let k = gen.from; k <= gen.to; k = addDays(k, 1)) {
      const wd = new Date(`${k}T12:00:00Z`).getUTCDay();
      if (!gen.days.includes(wd)) continue;
      let t = cotonouDate(k, gen.start);
      const end = cotonouDate(k, gen.end);
      while (t.getTime() + gen.duration * 60000 <= end.getTime()) {
        if (t.getTime() > Date.now()) out.push(new Date(t));
        t = new Date(t.getTime() + gen.duration * 60000);
      }
      if (out.length > 400) break;
    }
    return out;
  }, [gen]);

  const create = async () => {
    if (!preview.length) return;
    const rows = preview.map((d) => ({ starts_at: d.toISOString(), duration_min: gen.duration, location: gen.location.trim() || "Bureaux JAWA, Cotonou" }));
    const { error } = await supabase.from("internship_slots").upsert(rows, { onConflict: "starts_at", ignoreDuplicates: true });
    setMsg(error ? `Erreur : ${error.message}` : `${rows.length} créneau(x) ouvert(s). Les créneaux déjà existants ont été ignorés.`);
    load();
  };

  const removeSlot = async (id: string) => {
    await supabase.from("internship_slots").delete().eq("id", id).eq("is_booked", false);
    setSlots((p) => p.filter((s) => s.id !== id));
  };

  const removeFreeOfDay = async (list: Slot[]) => {
    const ids = list.filter((s) => !s.is_booked).map((s) => s.id);
    if (!ids.length || !confirm(`Supprimer les ${ids.length} créneau(x) libre(s) de ce jour ?`)) return;
    await supabase.from("internship_slots").delete().in("id", ids).eq("is_booked", false);
    load();
  };

  const cancel = async (b: Booking) => {
    if (!confirm(`Annuler l'entretien de ${b.full_name} ? Le créneau redeviendra disponible.`)) return;
    const { error } = await supabase.rpc("cancel_internship_booking", { p_booking_id: b.id });
    if (error) alert("Erreur lors de l'annulation");
    load();
  };

  const copy = async () => {
    await navigator.clipboard.writeText(PUBLIC_URL);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const toggleDay = (v: number) => setGen((g) => ({ ...g, days: g.days.includes(v) ? g.days.filter((d) => d !== v) : [...g.days, v] }));

  const upcoming = bookings.filter((b) => b.slot && new Date(b.slot.starts_at).getTime() > Date.now() - 3600000);
  const past = bookings.filter((b) => !upcoming.includes(b));
  const freeCount = slots.filter((s) => !s.is_booked).length;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-3xl font-display font-bold text-jawaBlack dark:text-white">Entretiens de stage</h2>
          <p className="text-gray-500 dark:text-white/60 mt-1">
            Ouvrez des créneaux, puis envoyez le lien aux candidats. {freeCount} créneau(x) libre(s), {upcoming.length} entretien(s) à venir.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-gray-200 dark:border-white/10 bg-white dark:bg-white/5 p-1.5 pl-4">
          <span className="text-sm text-gray-600 dark:text-white/70">{PUBLIC_URL.replace("https://", "")}</span>
          <button onClick={copy} className="rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-white">
            {copied ? "Copié ✓" : "Copier le lien"}
          </button>
        </div>
      </div>

      {msg && (
        <div className="rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm text-primary dark:text-white/80" onClick={() => setMsg(null)}>
          {msg}
        </div>
      )}

      {/* ─── Entretiens réservés ─── */}
      <section className={card}>
        <div className="border-b border-gray-100 dark:border-white/10 px-6 py-4">
          <h3 className="font-bold text-gray-900 dark:text-white">Entretiens à venir</h3>
        </div>
        {loading ? (
          <p className="p-8 text-center text-gray-500">Chargement…</p>
        ) : upcoming.length === 0 ? (
          <p className="p-8 text-center text-gray-500 dark:text-white/60">Aucun entretien réservé pour l'instant.</p>
        ) : (
          <div className="divide-y divide-gray-100 dark:divide-white/10">
            {upcoming.map((b) => (
              <BookingRow key={b.id} b={b} onCancel={() => cancel(b)} />
            ))}
          </div>
        )}
      </section>

      {/* ─── Ouvrir des créneaux ─── */}
      <section className={`${card} p-6`}>
        <h3 className="font-bold text-gray-900 dark:text-white">Ouvrir des créneaux</h3>
        <p className="mt-1 text-sm text-gray-500 dark:text-white/60">Heures de Cotonou. Les créneaux déjà ouverts ne sont pas dupliqués.</p>
        <div className="mt-5 grid gap-4 md:grid-cols-4">
          <label>
            <span className={lbl}>Du</span>
            <input type="date" className={inputCls} value={gen.from} min={today()} onChange={(e) => setGen({ ...gen, from: e.target.value })} />
          </label>
          <label>
            <span className={lbl}>Au</span>
            <input type="date" className={inputCls} value={gen.to} min={gen.from} onChange={(e) => setGen({ ...gen, to: e.target.value })} />
          </label>
          <label>
            <span className={lbl}>De</span>
            <input type="time" step={900} className={inputCls} value={gen.start} onChange={(e) => setGen({ ...gen, start: e.target.value })} />
          </label>
          <label>
            <span className={lbl}>À</span>
            <input type="time" step={900} className={inputCls} value={gen.end} onChange={(e) => setGen({ ...gen, end: e.target.value })} />
          </label>
          <div className="md:col-span-2">
            <span className={lbl}>Jours</span>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {WEEKDAYS.map((d) => (
                <button
                  key={d.v}
                  type="button"
                  onClick={() => toggleDay(d.v)}
                  className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${
                    gen.days.includes(d.v) ? "bg-primary text-white" : "bg-gray-100 text-gray-600 dark:bg-white/10 dark:text-white/60"
                  }`}
                >
                  {d.l}
                </button>
              ))}
            </div>
          </div>
          <label>
            <span className={lbl}>Durée</span>
            <select className={inputCls} value={gen.duration} onChange={(e) => setGen({ ...gen, duration: Number(e.target.value) })}>
              {[15, 20, 30, 45, 60].map((n) => (
                <option key={n} value={n}>
                  {n} min
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className={lbl}>Lieu</span>
            <input className={inputCls} value={gen.location} onChange={(e) => setGen({ ...gen, location: e.target.value })} placeholder="Bureaux JAWA, Cotonou / Google Meet" />
          </label>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-4">
          <button
            onClick={create}
            disabled={!preview.length}
            className="rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-primary/25 disabled:opacity-40"
          >
            Ouvrir {preview.length} créneau{preview.length > 1 ? "x" : ""}
          </button>
          {preview.length > 0 && (
            <span className="text-sm text-gray-500 dark:text-white/50">
              du {fmtDay(preview[0].toISOString(), { day: "numeric", month: "long" })} au{" "}
              {fmtDay(preview[preview.length - 1].toISOString(), { day: "numeric", month: "long" })}
            </span>
          )}
        </div>
      </section>

      {/* ─── Créneaux ouverts ─── */}
      <section className={card}>
        <div className="border-b border-gray-100 dark:border-white/10 px-6 py-4">
          <h3 className="font-bold text-gray-900 dark:text-white">Créneaux ouverts</h3>
        </div>
        {slots.length === 0 ? (
          <p className="p-8 text-center text-gray-500 dark:text-white/60">Aucun créneau à venir.</p>
        ) : (
          <div className="divide-y divide-gray-100 dark:divide-white/10">
            {groupByDay(slots).map(([k, list]) => (
              <div key={k} className="flex flex-col gap-3 px-6 py-4 md:flex-row md:items-start">
                <div className="w-44 shrink-0">
                  <p className="text-sm font-semibold capitalize text-gray-900 dark:text-white">{fmtDay(list[0].starts_at)}</p>
                  <button onClick={() => removeFreeOfDay(list)} className="mt-1 text-xs text-gray-400 hover:text-red-500">
                    Vider les créneaux libres
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {list.map((s) =>
                    s.is_booked ? (
                      <span key={s.id} className="rounded-lg bg-primary px-2.5 py-1.5 text-xs font-semibold text-white" title="Réservé">
                        {fmtTime(s.starts_at)} · réservé
                      </span>
                    ) : (
                      <span
                        key={s.id}
                        className="group inline-flex items-center gap-1 rounded-lg bg-gray-100 px-2.5 py-1.5 text-xs font-semibold text-gray-700 dark:bg-white/10 dark:text-white/80"
                      >
                        {fmtTime(s.starts_at)}
                        <button onClick={() => removeSlot(s.id)} className="text-gray-400 hover:text-red-500" title="Supprimer ce créneau">
                          ×
                        </button>
                      </span>
                    )
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {past.length > 0 && (
        <details className={card}>
          <summary className="cursor-pointer px-6 py-4 font-bold text-gray-900 dark:text-white">Entretiens passés (30 derniers jours) · {past.length}</summary>
          <div className="divide-y divide-gray-100 dark:divide-white/10 border-t border-gray-100 dark:border-white/10">
            {past.map((b) => (
              <BookingRow key={b.id} b={b} />
            ))}
          </div>
        </details>
      )}
    </div>
  );
};

const BookingRow: React.FC<{ b: Booking; onCancel?: () => void }> = ({ b, onCancel }) => (
  <div className="flex flex-col gap-4 p-6 md:flex-row md:items-start">
    <div className="w-52 shrink-0">
      <p className="text-sm font-bold capitalize text-primary">{b.slot ? fmtFull(b.slot.starts_at) : "—"}</p>
      <p className="mt-0.5 text-xs text-gray-500 dark:text-white/50">
        {b.slot?.duration_min} min · {b.slot?.location}
      </p>
    </div>
    <div className="min-w-0 flex-1">
      <p className="font-bold text-gray-900 dark:text-white">{b.full_name}</p>
      <p className="mt-0.5 text-sm text-gray-600 dark:text-white/70">
        {[b.field, b.school, b.period].filter(Boolean).join(" · ") || "—"}
      </p>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <a href={`mailto:${b.email}`} className="text-primary hover:underline">
          {b.email}
        </a>
        {b.phone && (
          <a href={`https://wa.me/${b.phone.replace(/[^\d]/g, "")}`} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
            {b.phone}
          </a>
        )}
        {b.cv_url && /^https?:\/\//i.test(b.cv_url) && (
          <a href={b.cv_url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
            Voir le CV
          </a>
        )}
      </div>
      {b.message && (
        <p className="mt-3 rounded-lg border border-gray-100 bg-gray-50 p-3 text-sm text-gray-600 dark:border-white/5 dark:bg-black/20 dark:text-white/70">
          {b.message}
        </p>
      )}
    </div>
    {onCancel && (
      <button
        onClick={onCancel}
        className="shrink-0 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 dark:border-red-500/30 dark:text-red-400 dark:hover:bg-red-500/10"
      >
        Annuler
      </button>
    )}
  </div>
);

export default InternshipManager;
