import React, { useEffect, useMemo, useRef, useState } from "react";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { supabase } from "../supabaseClient";
import {
  Slot,
  bookingError,
  dayKey,
  downloadIcs,
  fmtDay,
  fmtFull,
  fmtTime,
  googleCalendarUrl,
  groupByDay,
  notifyBooking
} from "../lib/stage";

const FIELDS = [
  "Développement web",
  "Développement mobile",
  "Design UI/UX",
  "Graphisme & identité visuelle",
  "Marketing digital & réseaux sociaux",
  "Réseaux, infrastructure & maintenance",
  "Cybersécurité",
  "Autre"
];

const input =
  "mt-1.5 w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/5 text-jawaBlack dark:text-white text-sm focus:outline-none focus:border-primary dark:focus:border-primary transition placeholder:text-gray-400 dark:placeholder:text-white/30";

const Field: React.FC<{ label: string; children: React.ReactNode; className?: string }> = ({ label, children, className = "" }) => (
  <label className={`block ${className}`}>
    <span className="text-xs font-semibold text-gray-600 dark:text-white/60">{label}</span>
    {children}
  </label>
);

type Form = {
  full_name: string;
  email: string;
  phone: string;
  school: string;
  field: string;
  period: string;
  cv_url: string;
  message: string;
};

const EMPTY: Form = { full_name: "", email: "", phone: "", school: "", field: "", period: "", cv_url: "", message: "" };

const useNoIndex = () => {
  useEffect(() => {
    const prevTitle = document.title;
    document.title = "Entretien de stage · JAWA Agence";
    const m = document.createElement("meta");
    m.name = "robots";
    m.content = "noindex, nofollow";
    document.head.appendChild(m);
    return () => {
      document.title = prevTitle;
      m.remove();
    };
  }, []);
};

const Step: React.FC<{ n: number; label: string }> = ({ n, label }) => (
  <div className="mb-5 flex items-center gap-3">
    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-sm font-bold text-white">{n}</span>
    <h2 className="font-display text-lg font-bold first-letter:uppercase">{label}</h2>
  </div>
);

const StagePage: React.FC = () => {
  useNoIndex();
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [day, setDay] = useState<string | null>(null);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [f, setF] = useState<Form>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ id: string; slot: Slot } | null>(null);
  const formRef = useRef<HTMLDivElement>(null);

  const load = async () => {
    const from = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    const { data } = await supabase
      .from("internship_slots")
      .select("*")
      .eq("is_booked", false)
      .gt("starts_at", from)
      .order("starts_at", { ascending: true });
    const list = (data as Slot[]) || [];
    setSlots(list);
    setDay((d) => (d && list.some((s) => dayKey(s.starts_at) === d) ? d : list[0] ? dayKey(list[0].starts_at) : null));
  };

  useEffect(() => {
    load();
  }, []);

  const days = useMemo(() => groupByDay(slots || []), [slots]);
  const daySlots = days.find(([k]) => k === day)?.[1] || [];

  const pick = (s: Slot) => {
    setSlot(s);
    setError(null);
    if (window.matchMedia("(max-width: 1023px)").matches) {
      setTimeout(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    }
  };

  const on = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setF((p) => ({ ...p, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slot) return;
    setBusy(true);
    setError(null);
    const { data, error: err } = await supabase.rpc("book_internship_slot", {
      p_slot_id: slot.id,
      p_full_name: f.full_name,
      p_email: f.email,
      p_phone: f.phone,
      p_school: f.school,
      p_field: f.field,
      p_period: f.period,
      p_cv_url: f.cv_url,
      p_message: f.message
    });
    if (err) {
      setBusy(false);
      setError(bookingError(err.message));
      if (/SLOT_TAKEN|SLOT_TOO_LATE|SLOT_NOT_FOUND/.test(err.message)) {
        setSlot(null);
        load();
      }
      return;
    }
    await notifyBooking({ ...f, starts_at: slot.starts_at, duration_min: slot.duration_min, location: slot.location });
    setBusy(false);
    setDone({ id: (data as any)?.booking_id || slot.id, slot });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="bg-jawaWhite text-jawaBlack dark:bg-jawaBlack dark:text-white transition-colors duration-300">
      <Header />
      <main className="min-h-screen pt-20">
        {/* En-tête */}
        <section className="relative overflow-hidden bg-hero-gradient text-white">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20 lg:px-8">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/70">Stage chez JAWA</p>
            <h1 className="mt-3 font-display text-3xl font-bold leading-tight md:text-5xl">
              {done ? "C'est réservé !" : "Réservez votre entretien de stage"}
            </h1>
            <p className="mt-4 max-w-2xl text-white/80 md:text-lg">
              {done
                ? "Un e-mail de confirmation vient de vous être envoyé. Ajoutez le rendez-vous à votre agenda pour ne pas l'oublier."
                : "Choisissez le créneau qui vous convient, laissez-nous quelques informations sur vous, et c'est confirmé. Les horaires sont à l'heure de Cotonou."}
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 md:py-16 lg:px-8">
          {done ? (
            <Confirmation id={done.id} slot={done.slot} name={f.full_name} />
          ) : slots === null ? (
            <p className="py-16 text-center text-gray-500 dark:text-white/60">Chargement des créneaux…</p>
          ) : slots.length === 0 ? (
            <div className="rounded-2xl border border-gray-100 bg-gray-50 p-10 text-center dark:border-white/10 dark:bg-white/5">
              <p className="text-lg text-gray-700 dark:text-white/80">Aucun créneau n'est ouvert pour le moment.</p>
              <p className="mt-2 text-gray-500 dark:text-white/60">
                Revenez dans quelques jours, ou écrivez-nous à{" "}
                <a href="mailto:contact@jawa-agence.com" className="font-semibold text-primary hover:underline dark:text-[#8C7DFF]">
                  contact@jawa-agence.com
                </a>
                .
              </p>
            </div>
          ) : (
            <div className="grid gap-10 lg:grid-cols-12">
              {/* Créneau */}
              <div className="min-w-0 lg:col-span-7">
                <Step n={1} label="Choisissez un jour" />
                <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
                  {days.map(([k, list]) => {
                    const active = k === day;
                    const iso = list[0].starts_at;
                    return (
                      <button
                        key={k}
                        type="button"
                        onClick={() => {
                          setDay(k);
                          setSlot(null);
                        }}
                        className={`flex w-[5.5rem] shrink-0 flex-col items-center rounded-2xl border px-2 py-3 transition ${
                          active
                            ? "border-primary bg-primary text-white shadow-lg shadow-primary/25"
                            : "border-gray-200 bg-white hover:border-primary dark:border-white/10 dark:bg-white/5"
                        }`}
                      >
                        <span className={`text-[11px] font-semibold uppercase ${active ? "text-white/80" : "text-gray-500 dark:text-white/50"}`}>
                          {fmtDay(iso, { weekday: "short" })}
                        </span>
                        <span className="mt-1 text-2xl font-bold leading-none">{fmtDay(iso, { day: "numeric" })}</span>
                        <span className={`mt-1 text-xs ${active ? "text-white/80" : "text-gray-500 dark:text-white/50"}`}>{fmtDay(iso, { month: "short" })}</span>
                        <span className={`mt-2 text-[11px] font-medium ${active ? "text-white" : "text-primary dark:text-[#8C7DFF]"}`}>
                          {list.length} créneau{list.length > 1 ? "x" : ""}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {day && (
                  <div className="mt-10">
                    <Step n={2} label={`Choisissez une heure · ${fmtDay(daySlots[0]?.starts_at || "")}`} />
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
                      {daySlots.map((s) => {
                        const active = slot?.id === s.id;
                        return (
                          <button
                            key={s.id}
                            type="button"
                            data-time
                            onClick={() => pick(s)}
                            className={`rounded-xl border py-3 text-center text-sm font-semibold tabular-nums transition ${
                              active
                                ? "border-primary bg-primary text-white shadow-lg shadow-primary/25"
                                : "border-gray-200 bg-white hover:border-primary hover:text-primary dark:border-white/10 dark:bg-white/5"
                            }`}
                          >
                            {fmtTime(s.starts_at)}
                          </button>
                        );
                      })}
                    </div>
                    <p className="mt-4 text-sm text-gray-500 dark:text-white/50">
                      {daySlots[0]?.duration_min} min · {daySlots[0]?.location}
                    </p>
                  </div>
                )}
              </div>

              {/* Informations */}
              <div ref={formRef} className="min-w-0 scroll-mt-24 lg:col-span-5">
                <div className="lg:sticky lg:top-28">
                  <Step n={3} label="Vos informations" />
                  <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-soft dark:border-white/10 dark:bg-white/5 md:p-8">
                    {slot ? (
                      <div className="mb-6 rounded-xl bg-primary/5 p-4 dark:bg-primary/20">
                        <p className="font-semibold text-primary first-letter:uppercase dark:text-white">{fmtFull(slot.starts_at)}</p>
                        <p className="mt-0.5 text-sm text-gray-600 dark:text-white/70">
                          {slot.duration_min} min · {slot.location}
                        </p>
                      </div>
                    ) : (
                      <p className="mb-6 rounded-xl bg-gray-50 p-4 text-sm text-gray-500 dark:bg-black/20 dark:text-white/60">
                        Sélectionnez d'abord un créneau.
                      </p>
                    )}

                    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
                      <Field label="Nom complet *" className="sm:col-span-2">
                        <input className={input} value={f.full_name} onChange={on("full_name")} required minLength={2} maxLength={120} autoComplete="name" />
                      </Field>
                      <Field label="Email *">
                        <input type="email" className={input} value={f.email} onChange={on("email")} required autoComplete="email" />
                      </Field>
                      <Field label="Téléphone / WhatsApp *">
                        <input type="tel" className={input} value={f.phone} onChange={on("phone")} required placeholder="+229…" autoComplete="tel" maxLength={40} />
                      </Field>
                      <Field label="École / Université">
                        <input className={input} value={f.school} onChange={on("school")} maxLength={160} />
                      </Field>
                      <Field label="Domaine souhaité *">
                        <select className={input} value={f.field} onChange={on("field")} required>
                          <option value="">Sélectionner</option>
                          {FIELDS.map((x) => (
                            <option key={x}>{x}</option>
                          ))}
                        </select>
                      </Field>
                      <Field label="Période de stage">
                        <input className={input} value={f.period} onChange={on("period")} placeholder="ex. juin à août" maxLength={160} />
                      </Field>
                      <Field label="Lien vers votre CV">
                        <input type="url" className={input} value={f.cv_url} onChange={on("cv_url")} placeholder="https://drive…" maxLength={500} />
                      </Field>
                      <Field label="Un mot sur vous" className="sm:col-span-2">
                        <textarea
                          className={`${input} resize-none`}
                          rows={3}
                          value={f.message}
                          onChange={on("message")}
                          maxLength={2000}
                          placeholder="Vos compétences, ce que vous aimeriez apprendre…"
                        />
                      </Field>

                      {error && (
                        <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300 sm:col-span-2">
                          {error}
                        </p>
                      )}

                      <button
                        type="submit"
                        disabled={!slot || busy}
                        className="rounded-xl bg-primary px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-primary/25 transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50 sm:col-span-2"
                      >
                        {busy ? "Réservation…" : "Confirmer l'entretien"}
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>
      </main>
      <Footer />
    </div>
  );
};

const Confirmation: React.FC<{ id: string; slot: Slot; name: string }> = ({ id, slot, name }) => (
  <div className="mx-auto max-w-2xl rounded-2xl border border-gray-100 bg-white p-8 text-center shadow-soft dark:border-white/10 dark:bg-white/5 md:p-12">
    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary text-2xl text-white">✓</div>
    <p className="mt-6 text-xs font-semibold uppercase tracking-[0.2em] text-primary dark:text-white/60">Entretien confirmé</p>
    <p className="mt-3 font-display text-2xl font-bold first-letter:uppercase md:text-3xl">{fmtFull(slot.starts_at)}</p>
    <p className="mt-2 text-gray-600 dark:text-white/70">
      {slot.duration_min} min · {slot.location}
    </p>
    <p className="mx-auto mt-6 max-w-md text-gray-600 dark:text-white/70">
      Merci {name.split(" ")[0]}, nous avons bien reçu votre demande. En cas d'empêchement, prévenez-nous à{" "}
      <a href="mailto:contact@jawa-agence.com" className="font-semibold text-primary hover:underline dark:text-[#8C7DFF]">
        contact@jawa-agence.com
      </a>
      .
    </p>
    <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
      <a
        href={googleCalendarUrl(slot)}
        target="_blank"
        rel="noopener noreferrer"
        className="rounded-xl bg-primary px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-primary/25 transition hover:bg-primary/90"
      >
        Ajouter à Google Agenda
      </a>
      <button
        type="button"
        onClick={() => downloadIcs(slot, id)}
        className="rounded-xl border border-gray-200 px-6 py-3.5 text-sm font-semibold transition hover:border-primary hover:text-primary dark:border-white/15"
      >
        Outlook / Apple (.ics)
      </button>
    </div>
  </div>
);

export default StagePage;
