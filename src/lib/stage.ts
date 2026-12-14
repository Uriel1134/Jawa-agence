/* Réservation d'entretiens de stage : types et utilitaires partagés */

export const TZ = "Africa/Porto-Novo"; // Cotonou, UTC+1 toute l'année
export const TZ_OFFSET = "+01:00";

export interface Slot {
  id: string;
  starts_at: string;
  duration_min: number;
  location: string;
  is_booked: boolean;
}

export interface Booking {
  id: string;
  slot_id: string;
  full_name: string;
  email: string;
  phone: string | null;
  school: string | null;
  field: string | null;
  period: string | null;
  cv_url: string | null;
  message: string | null;
  status: "confirmed" | "cancelled";
  created_at: string;
  slot?: Slot | null;
}

/** Clé de jour "AAAA-MM-JJ" dans le fuseau de Cotonou */
export const dayKey = (iso: string) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));

export const fmtTime = (iso: string) =>
  new Intl.DateTimeFormat("fr-FR", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

export const fmtDay = (iso: string, opts: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long" }) =>
  new Intl.DateTimeFormat("fr-FR", { timeZone: TZ, ...opts }).format(new Date(iso));

export const fmtFull = (iso: string) => `${fmtDay(iso, { weekday: "long", day: "numeric", month: "long", year: "numeric" })} à ${fmtTime(iso)}`;

/** "2026-12-20" + "09:30" (heure de Cotonou) → Date */
export const cotonouDate = (day: string, time: string) => new Date(`${day}T${time}:00${TZ_OFFSET}`);

export const groupByDay = <T extends { starts_at: string }>(items: T[]) => {
  const map = new Map<string, T[]>();
  for (const it of items) {
    const k = dayKey(it.starts_at);
    if (!map.has(k)) map.set(k, []);
    map.get(k)!.push(it);
  }
  return Array.from(map.entries());
};

/* ─── Ajout au calendrier ─────────────────────────────────────────────────── */
const icsStamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

const EVENT_TITLE = "Entretien de stage · JAWA Agence";

export const googleCalendarUrl = (slot: Pick<Slot, "starts_at" | "duration_min" | "location">) => {
  const start = new Date(slot.starts_at);
  const end = new Date(start.getTime() + slot.duration_min * 60000);
  const p = new URLSearchParams({
    action: "TEMPLATE",
    text: EVENT_TITLE,
    dates: `${icsStamp(start)}/${icsStamp(end)}`,
    location: slot.location,
    details: "Entretien pour un stage chez JAWA Agence. En cas d'empêchement, écrivez à contact@jawa-agence.com."
  });
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
};

export const downloadIcs = (slot: Pick<Slot, "starts_at" | "duration_min" | "location">, uid: string) => {
  const start = new Date(slot.starts_at);
  const end = new Date(start.getTime() + slot.duration_min * 60000);
  const esc = (s: string) => s.replace(/[\\;,]/g, (m) => `\\${m}`);
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//JAWA Agence//Stage//FR",
    "BEGIN:VEVENT",
    `UID:${uid}@jawa-agence.com`,
    `DTSTAMP:${icsStamp(new Date())}`,
    `DTSTART:${icsStamp(start)}`,
    `DTEND:${icsStamp(end)}`,
    `SUMMARY:${esc(EVENT_TITLE)}`,
    `LOCATION:${esc(slot.location)}`,
    "DESCRIPTION:En cas d'empêchement\\, écrivez à contact@jawa-agence.com.",
    "BEGIN:VALARM",
    "TRIGGER:-PT1H",
    "ACTION:DISPLAY",
    "DESCRIPTION:Entretien JAWA dans 1 heure",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR"
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "entretien-jawa.ics";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

/* ─── Notification e-mail (FormSubmit) ───────────────────────────────────────
   Envoie la réservation à l'agence et une confirmation au candidat.
   La toute première fois, FormSubmit envoie un lien d'activation à l'adresse
   de l'agence : il faut cliquer dessus une seule fois. */
export const NOTIFY_EMAIL = "contact@jawa-agence.com";

export const notifyBooking = async (data: {
  full_name: string;
  email: string;
  phone?: string;
  school?: string;
  field?: string;
  period?: string;
  cv_url?: string;
  message?: string;
  starts_at: string;
  duration_min: number;
  location: string;
}) => {
  const when = fmtFull(data.starts_at);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);
  try {
    await fetch(`https://formsubmit.co/ajax/${NOTIFY_EMAIL}`, {
      method: "POST",
      keepalive: true,
      signal: ctrl.signal,
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        _subject: `Entretien de stage réservé · ${data.full_name} · ${when}`,
        _template: "table",
        _captcha: "false",
        _autoresponse:
          `Bonjour ${data.full_name},\n\nVotre entretien de stage avec JAWA Agence est confirmé pour le ${when} ` +
          `(heure de Cotonou), durée ${data.duration_min} min.\nLieu : ${data.location}\n\n` +
          `En cas d'empêchement, répondez simplement à ce message.\n\nÀ bientôt,\nL'équipe JAWA`,
        Créneau: `${when} (${data.duration_min} min)`,
        Lieu: data.location,
        name: data.full_name,
        email: data.email,
        Téléphone: data.phone || "—",
        École: data.school || "—",
        Domaine: data.field || "—",
        Période: data.period || "—",
        Message: data.message || "—"
      })
    });
  } catch {
    /* La réservation est enregistrée même si l'e-mail échoue */
  } finally {
    clearTimeout(timer);
  }
};

export const bookingError = (msg: string) => {
  if (msg.includes("SLOT_TAKEN")) return "Ce créneau vient d'être réservé par quelqu'un d'autre. Choisissez-en un autre.";
  if (msg.includes("SLOT_TOO_LATE")) return "Ce créneau est trop proche. Choisissez un créneau à plus d'une heure.";
  if (msg.includes("ALREADY_BOOKED")) return "Vous avez déjà un entretien à venir avec cette adresse e-mail.";
  if (msg.includes("SLOT_NOT_FOUND")) return "Ce créneau n'existe plus. Actualisez la page.";
  return "La réservation n'a pas pu être enregistrée. Réessayez dans un instant.";
};
