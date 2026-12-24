"use client";

import { useMemo, useState, useTransition } from "react";

export type Question =
  | {
      type: "choice";
      id: string;
      label: string;
      helper?: string;
      options: { value: string; label: string }[];
      // Réponse qui arrête le parcours sur un écran dédié (trouble alimentaire) :
      // jamais pour trier commercialement. Rien n'est envoyé dans ce cas, une
      // information médicale est une donnée sensible (RGPD, art. 9).
      exitOn?: string[];
      exitScreen?: { title: string; body: string };
    }
  | { type: "textarea"; id: string; label: string; placeholder?: string; helper?: string }
  | { type: "contact"; id: "contact"; label: string; helper?: string };

export type Answers = Record<string, string>;
type SubmitResult = { ok: true } | { ok: false; error: string };

// Calendly pré-rempli : nom et email dans les paramètres qu'il reconnaît, et
// l'origine dans utm_campaign.
function buildCalendlyUrl(base: string, campaignTag: string, answers: Answers) {
  const url = new URL(base);
  const name = [answers.prenom, answers.nom].filter(Boolean).join(" ").trim();
  if (name) url.searchParams.set("name", name);
  if (answers.email) url.searchParams.set("email", answers.email);
  url.searchParams.set("utm_campaign", campaignTag);
  return url.toString();
}

// Coordonnées déjà données dans l'appli, passées dans le fragment d'URL
// (#prenom=...) : un fragment n'est envoyé à aucun serveur.
const PREFILL_KEYS = ["prenom", "nom", "email", "telephone"] as const;

export function parsePrefill(hash: string): Answers {
  const out: Answers = {};
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  for (const key of PREFILL_KEYS) {
    const v = (params.get(key) ?? "").trim().slice(0, 120);
    if (v) out[key] = v;
  }
  return out;
}

const CONTACT = [
  { key: "prenom", label: "Ton prénom", type: "text", auto: "given-name" },
  { key: "email", label: "Ton email", type: "email", auto: "email" },
  { key: "telephone", label: "Ton numéro", type: "tel", auto: "tel" },
] as const;

const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());

function Shell({ progress, onBack, children, foot }: { progress?: number; onBack?: () => void; children: React.ReactNode; foot?: React.ReactNode }) {
  return (
    <div className="f">
      <header className="f-top">
        <button type="button" className="f-back" onClick={onBack} hidden={!onBack} aria-label="Question précédente">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
        </button>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.webp" alt="EP Coaching" />
        {progress !== undefined && <div className="f-bar" role="progressbar" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100} aria-label="Avancement"><i style={{ width: `${progress * 100}%` }} /></div>}
      </header>
      <main className="f-main">{children}</main>
      {foot && <div className="f-foot">{foot}</div>}
    </div>
  );
}

export default function Wizard({
  intro, questions, onSubmit, successTitle, successBody, calendlyUrl, campaignTag,
}: {
  intro: { title: string; body: string };
  questions: Question[];
  onSubmit: (answers: Answers) => Promise<SubmitResult>;
  successTitle: string;
  successBody: string;
  calendlyUrl: string;
  campaignTag: string;
}) {
  const [step, setStep] = useState(-1);
  const [answers, setAnswers] = useState<Answers>({});
  const [state, setState] = useState<"idle" | "done" | "error" | "excluded">("idle");
  const [exitScreen, setExitScreen] = useState<{ title: string; body: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const q = questions[step];
  const calendly = useMemo(() => buildCalendlyUrl(calendlyUrl, campaignTag, answers), [calendlyUrl, campaignTag, answers]);
  const set = (id: string, v: string) => setAnswers((a) => ({ ...a, [id]: v }));

  function start() {
    // Lu au clic : au premier rendu, le serveur ne connaît pas le fragment.
    setAnswers((a) => ({ ...parsePrefill(window.location.hash), ...a }));
    setStep(0);
  }

  function send() {
    startTransition(async () => {
      const result = await onSubmit(answers);
      setState(result.ok ? "done" : "error");
    });
  }

  function choose(value: string) {
    if (q?.type !== "choice") return;
    set(q.id, value);
    if (q.exitOn?.includes(value)) {
      setExitScreen(q.exitScreen ?? null);
      setState("excluded");
      return;
    }
    // Le temps de voir son choix se cocher, puis la suite arrive toute seule.
    const at = step;
    setTimeout(() => setStep((s) => (s === at ? s + 1 : s)), 180);
  }

  if (step < 0) {
    return (
      <Shell foot={<><button type="button" className="f-btn" onClick={start}>Commencer</button><p className="f-note">Moins de 2 minutes</p></>}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="f-face" src="/visage.webp" alt="Emmanuel" width={76} height={76} />
        <h1>{intro.title}</h1>
        <p className="f-sub">{intro.body}</p>
      </Shell>
    );
  }

  // Jamais de réservation sur cet écran : on oriente, c'est tout.
  if (state === "excluded") {
    return (
      <Shell onBack={() => setState("idle")}>
        <h1>{exitScreen?.title ?? "Merci de me l'avoir dit"}</h1>
        <p className="f-sub">{exitScreen?.body}</p>
        <p className="f-sub">Parles-en à ton médecin. Si tu te sens très mal, appelle le 3114, c&rsquo;est gratuit et quelqu&rsquo;un répond jour et nuit.</p>
      </Shell>
    );
  }

  // Un enregistrement raté ne bloque jamais la réservation.
  if (state === "done" || state === "error") {
    const ko = state === "error";
    return (
      <Shell foot={<>
        <a className="f-btn" href={calendly}>Choisir mon créneau</a>
        <p className="f-note">{ko ? <button type="button" onClick={send} disabled={isPending}>{isPending ? "Envoi…" : "Renvoyer mes réponses"}</button> : "30 minutes en visio, sans frais"}</p>
      </>}>
        <h1>{ko ? "Tes réponses sont pas parties" : successTitle}</h1>
        <p className="f-sub">{ko ? "C'est un souci chez moi. Tu peux réserver quand même, on verra tout ça en direct." : successBody}</p>
      </Shell>
    );
  }

  if (!q) return null;
  const last = step === questions.length - 1;
  const ready = q.type === "contact"
    ? !!answers.prenom?.trim() && isEmail(answers.email ?? "") && (answers.telephone ?? "").replace(/\D/g, "").length >= 8
    : !!answers[q.id]?.trim();
  const next = () => (last ? send() : setStep(step + 1));

  return (
    <Shell
      progress={(step + 1) / questions.length}
      onBack={() => setStep(step - 1)}
      foot={q.type === "choice" ? undefined : (
        <button type="submit" form="f-form" className="f-btn" disabled={!ready || isPending}>{isPending ? "Envoi…" : last ? "Voir les créneaux" : "Continuer"}</button>
      )}
    >
      <form id="f-form" key={q.id} className="f-step" onSubmit={(e) => { e.preventDefault(); if (ready && !isPending) next(); }}>
        <h1 id="f-q">{q.label}</h1>
        {q.helper && <p className="f-sub">{q.helper}</p>}
        {q.type === "choice" && (
          <div className="f-opts" role="radiogroup" aria-labelledby="f-q">
            {q.options.map((o) => (
              <button key={o.value} type="button" role="radio" aria-checked={answers[q.id] === o.value} className="f-opt" onClick={() => choose(o.value)}>{o.label}</button>
            ))}
          </div>
        )}
        {q.type === "textarea" && (
          <div className="f-fields">
            <textarea className="f-in" aria-labelledby="f-q" value={answers[q.id] ?? ""} onChange={(e) => set(q.id, e.target.value)} placeholder={q.placeholder} rows={4} maxLength={2000} />
          </div>
        )}
        {q.type === "contact" && (
          <div className="f-fields">
            {CONTACT.map((f) => (
              <input key={f.key} className="f-in" type={f.type} name={f.key} autoComplete={f.auto} autoCapitalize={f.key === "email" ? "none" : undefined}
                aria-label={f.label} placeholder={f.label} value={answers[f.key] ?? ""} onChange={(e) => set(f.key, e.target.value)} maxLength={120} />
            ))}
          </div>
        )}
      </form>
    </Shell>
  );
}
