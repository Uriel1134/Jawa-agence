import React, { useEffect, useId, useRef, useState } from "react";

/* Liste déroulante aux couleurs du site (remplace le <select> natif,
   dont les options sont illisibles en mode sombre sur certains navigateurs). */

type Variant = "rounded" | "sharp";

const styles: Record<Variant, { btn: string; open: string; menu: string; item: string; active: string; selected: string }> = {
  rounded: {
    btn: "mt-1.5 flex w-full items-center justify-between gap-3 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-left text-sm text-jawaBlack transition focus:outline-none dark:border-white/10 dark:bg-white/5 dark:text-white",
    open: "!border-primary",
    menu: "absolute left-0 right-0 z-30 mt-2 max-h-72 sm:left-auto sm:w-72 overflow-y-auto rounded-xl border border-gray-100 bg-white p-1.5 shadow-2xl dark:border-white/10 dark:bg-[#161616]",
    item: "flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-gray-700 dark:text-white/80",
    active: "bg-primary/10 text-primary dark:bg-white/10 dark:text-white",
    selected: "font-semibold text-primary dark:text-[#B8AEFF]"
  },
  sharp: {
    btn: "mt-2 flex w-full items-center justify-between gap-3 border border-white/15 bg-white/[0.04] px-4 py-3 text-left text-[15px] text-white transition focus:outline-none",
    open: "!border-[#8C7DFF]",
    menu: "absolute left-0 right-0 z-30 mt-1 max-h-72 sm:left-auto sm:w-72 overflow-y-auto border border-white/15 bg-[#111113] py-1 shadow-2xl",
    item: "flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-[15px] text-white/80",
    active: "bg-primary text-white",
    selected: "font-semibold text-[#B8AEFF]"
  }
};

export const SelectMenu: React.FC<{
  label: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
  placeholder?: string;
  required?: boolean;
  variant?: Variant;
  className?: string;
  labelClassName?: string;
}> = ({ label, value, options, onChange, placeholder = "Sélectionner", required, variant = "rounded", className = "", labelClassName = "" }) => {
  const s = styles[variant];
  const id = useId();
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(-1);
  const root = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const choose = (v: string) => {
    onChange(v);
    setOpen(false);
    btn.current?.focus();
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") return setOpen(false);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        setHi(Math.max(0, options.indexOf(value)));
        return;
      }
      setHi((h) => (e.key === "ArrowDown" ? Math.min(options.length - 1, h + 1) : Math.max(0, h - 1)));
    }
    if ((e.key === "Enter" || e.key === " ") && open && hi >= 0) {
      e.preventDefault();
      choose(options[hi]);
    }
  };

  return (
    <div ref={root} className={`relative ${className}`} onKeyDown={onKey}>
      <span id={`${id}-l`} className={labelClassName}>
        {label}
      </span>
      <button
        ref={btn}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={`${id}-l`}
        onClick={() => {
          setOpen((o) => !o);
          setHi(Math.max(0, options.indexOf(value)));
        }}
        className={`${s.btn} ${open ? s.open : ""}`}
      >
        <span className={value ? "" : "opacity-40"}>{value || placeholder}</span>
        <svg viewBox="0 0 24 24" className={`h-4 w-4 shrink-0 opacity-60 transition-transform ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth={2}>
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {/* Champ caché pour la validation native du formulaire */}
      {required && (
        <input
          tabIndex={-1}
          aria-hidden="true"
          required
          value={value}
          onChange={() => {}}
          className="pointer-events-none absolute bottom-0 left-4 h-px w-px opacity-0"
        />
      )}

      {open && (
        <ul role="listbox" aria-labelledby={`${id}-l`} className={s.menu}>
          {options.map((o, i) => (
            <li key={o} role="option" aria-selected={o === value}>
              <button
                type="button"
                onMouseEnter={() => setHi(i)}
                onClick={() => choose(o)}
                className={`${s.item} ${i === hi ? s.active : ""} ${o === value && i !== hi ? s.selected : ""}`}
              >
                {o}
                {o === value && (
                  <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={2.4}>
                    <path d="M5 12l5 5L20 7" />
                  </svg>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default SelectMenu;
