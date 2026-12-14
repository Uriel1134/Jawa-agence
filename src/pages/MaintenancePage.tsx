import React, { useEffect, useState } from "react";

/*
  JAWA AGENCY — Maintenance
  Style : 503 system error, monospace, austère, ultra-minimal
*/

export default function MaintenancePage() {
  const [ts, setTs] = useState(new Date().toISOString());

  useEffect(() => {
    const t = setInterval(() => setTs(new Date().toISOString()), 1000);
    return () => clearInterval(t);
  }, []);

  const REF = "MAINT-20250513-001";

  return (
    <div style={s.root}>
      {/* ── Top rule ── */}
      <div style={s.topBar} />

      <div style={s.page}>

        {/* Status code */}
        <p style={s.code}>503</p>

        {/* Divider */}
        <div style={s.divider} />

        {/* Title */}
        <h1 style={s.title}>Service Temporarily Unavailable</h1>

        {/* Message */}
        <p style={s.msg}>
          The server is currently unable to handle this request due to scheduled
          maintenance operations. No user action is required.
        </p>

        {/* Meta block */}
        <div style={s.meta}>
          <div style={s.metaRow}>
            <span style={s.metaKey}>Timestamp</span>
            <span style={s.metaVal}>{ts}</span>
          </div>
          <div style={s.metaRow}>
            <span style={s.metaKey}>Reference</span>
            <span style={s.metaVal}>{REF}</span>
          </div>
          <div style={s.metaRow}>
            <span style={s.metaKey}>Contact</span>
            <span style={s.metaVal}>
              <a href="mailto:contact@jawa-agence.com" style={s.link}>
                contact@jawa-agence.com
              </a>
            </span>
          </div>
        </div>

        {/* Footer */}
        <div style={s.footer}>
          <span style={s.footerBrand}>JAWA Agency</span>
          <span style={s.footerSep}>/</span>
          <span style={s.footerLoc}>Cotonou, Bénin</span>
        </div>
      </div>

      <style>{`
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #ffffff; }
        @media (prefers-color-scheme: dark) {
          body { background: #0e0e0e; }
        }
      `}</style>
    </div>
  );
}

/* ── Styles ──────────────────────────────────────────────────── */
const MONO = "'SF Mono', 'Fira Code', 'Fira Mono', 'Roboto Mono', 'Courier New', monospace";
const GRAY1 = "#111111";
const GRAY4 = "#555555";
const GRAY7 = "#aaaaaa";
const GRAY9 = "#e8e8e8";

const s: Record<string, React.CSSProperties> = {
  root: {
    minHeight: "100vh",
    background: "#ffffff",
    fontFamily: MONO,
    display: "flex",
    flexDirection: "column",
    color: GRAY1,
  },
  topBar: {
    height: 3,
    background: GRAY1,
    width: "100%",
    flexShrink: 0,
  },
  page: {
    flex: 1,
    maxWidth: 640,
    margin: "0 auto",
    padding: "6rem 2rem 4rem",
    width: "100%",
    display: "flex",
    flexDirection: "column",
    gap: "1.6rem",
  },
  code: {
    fontSize: "4.5rem",
    fontWeight: 700,
    letterSpacing: "-0.04em",
    color: GRAY1,
    lineHeight: 1,
  },
  divider: {
    height: 1,
    background: GRAY9,
    width: "100%",
  },
  title: {
    fontSize: "1.05rem",
    fontWeight: 500,
    letterSpacing: "0.01em",
    color: GRAY1,
  },
  msg: {
    fontSize: "0.82rem",
    color: GRAY4,
    lineHeight: 1.75,
    maxWidth: 520,
  },
  meta: {
    marginTop: "0.6rem",
    borderLeft: `2px solid ${GRAY9}`,
    paddingLeft: "1rem",
    display: "flex",
    flexDirection: "column",
    gap: "0.55rem",
  },
  metaRow: {
    display: "flex",
    gap: "2rem",
    fontSize: "0.75rem",
    alignItems: "baseline",
  },
  metaKey: {
    color: GRAY7,
    minWidth: 80,
    flexShrink: 0,
    textTransform: "uppercase" as const,
    letterSpacing: "0.08em",
    fontSize: "0.68rem",
  },
  metaVal: {
    color: GRAY4,
  },
  link: {
    color: GRAY4,
    textDecoration: "underline",
    textUnderlineOffset: 3,
  },
  footer: {
    marginTop: "auto",
    paddingTop: "3rem",
    display: "flex",
    alignItems: "center",
    gap: "0.8rem",
    fontSize: "0.72rem",
    color: GRAY7,
  },
  footerBrand: {
    fontWeight: 600,
    color: GRAY4,
    letterSpacing: "0.05em",
  },
  footerSep: {
    color: GRAY9,
  },
  footerLoc: {
    color: GRAY7,
  },
};
