"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { analyticsEnabled, CONSENT_EVENT, getChoice, setChoice } from "@/lib/analytics";

// Bandeau discret en bas de l'écran : affiché une seule fois, tant que le visiteur n'a pas choisi.
export default function AnalyticsConsent() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const refresh = () => setOpen(analyticsEnabled() && getChoice() === null);
    refresh();
    window.addEventListener(CONSENT_EVENT, refresh);
    return () => window.removeEventListener(CONSENT_EVENT, refresh);
  }, []);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-label="Mesure d'audience"
      className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-xl rounded-md border border-ink/10 bg-white p-4 shadow-lg sm:inset-x-auto sm:left-4"
    >
      <p className="font-body text-sm leading-snug text-ink">
        Nous aimerions mesurer l&apos;utilisation du site (pages vues, clics, parcours) pour l&apos;améliorer. Aucune publicité, les champs
        de formulaire sont masqués.{" "}
        <Link href="/confidentialite" className="font-semibold text-water underline hover:text-water-dark">
          En savoir plus
        </Link>
      </p>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={() => setChoice("yes")}
          className="rounded-md bg-water px-4 py-2 font-body text-sm font-semibold text-white hover:bg-water-dark"
        >
          Accepter
        </button>
        <button
          type="button"
          onClick={() => setChoice("no")}
          className="rounded-md border border-ink/20 px-4 py-2 font-body text-sm font-semibold text-ink hover:bg-ink/5"
        >
          Refuser
        </button>
      </div>
    </div>
  );
}

/** Lien « Modifier mon choix » (page confidentialité) : fait réapparaître le bandeau. */
export function AnalyticsChoiceReset() {
  return (
    <button type="button" onClick={() => setChoice(null)} className="font-semibold text-water underline hover:text-water-dark">
      Modifier mon choix sur la mesure d&apos;audience
    </button>
  );
}
