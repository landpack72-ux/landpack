// Mesure d'audience PostHog (statistiques, entonnoirs, enregistrements de session).
//
// Règles :
// - rien n'est chargé tant que le visiteur n'a pas cliqué « Accepter » (loi 09-08 + notre politique de confidentialité) ;
// - les requêtes passent par landpack.ma/ingest (voir next.config.ts) : la sécurité du site (CSP) reste stricte
//   et les bloqueurs de publicité ne coupent pas les statistiques ;
// - jamais sur l'admin ; tous les champs de formulaire sont masqués dans les enregistrements.
import type { PostHog } from "posthog-js";

export const ANALYTICS_KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY?.trim() ?? "";
export const ANALYTICS_REGION = process.env.NEXT_PUBLIC_POSTHOG_REGION === "us" ? "us" : "eu";

const CHOICE_KEY = "lp_analytics"; // "yes" | "no"
export const CONSENT_EVENT = "lp:analytics-consent";

let client: PostHog | null = null;
let starting: Promise<void> | null = null;

const isAdmin = () => typeof window !== "undefined" && window.location.pathname.startsWith("/admin");

export function analyticsEnabled(): boolean {
  return !!ANALYTICS_KEY && !isAdmin();
}

export function getChoice(): "yes" | "no" | null {
  try {
    const v = localStorage.getItem(CHOICE_KEY);
    return v === "yes" || v === "no" ? v : null;
  } catch {
    return null;
  }
}

export function setChoice(choice: "yes" | "no" | null) {
  try {
    if (choice) localStorage.setItem(CHOICE_KEY, choice);
    else localStorage.removeItem(CHOICE_KEY);
  } catch {
    /* navigateur sans stockage : le choix vaut pour cette visite seulement */
  }
  if (choice === "yes") void startAnalytics();
  if (choice !== "yes" && client) {
    client.opt_out_capturing();
    client.reset();
  }
  window.dispatchEvent(new Event(CONSENT_EVENT));
}

export function startAnalytics(): Promise<void> {
  if (!analyticsEnabled()) return Promise.resolve();
  if (client) {
    client.opt_in_capturing();
    return Promise.resolve();
  }
  starting ??= import("posthog-js")
    .then(({ default: posthog }) => {
      posthog.init(ANALYTICS_KEY, {
        api_host: "/ingest",
        ui_host: ANALYTICS_REGION === "us" ? "https://us.posthog.com" : "https://eu.posthog.com",
        defaults: "2025-11-30",
        capture_pageview: "history_change", // compte aussi les changements de page sans rechargement
        person_profiles: "identified_only", // pas de fiche nominative : on n'identifie jamais les visiteurs
        session_recording: { maskAllInputs: true },
        // Netlify abîme les corps compressés (gzip) en passant par le proxy /ingest : PostHog répondait 400.
        // On envoie donc en texte, un peu plus lourd mais fiable.
        disable_compression: true,
        before_send: (event) => (event && isAdmin() ? null : event),
      });
      client = posthog;
    })
    .catch(() => {
      starting = null; // échec de chargement : le site continue normalement
    });
  return starting;
}

/** Événement métier (ajout au panier, commande…). Ne fait rien sans consentement. */
export function track(event: string, properties?: Record<string, unknown>) {
  try {
    client?.capture(event, properties);
  } catch {
    /* la mesure d'audience ne doit jamais gêner une commande */
  }
}
