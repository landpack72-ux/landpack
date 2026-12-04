// Exécuté dans le navigateur avant que le site devienne interactif (convention Next.js).
// Démarre PostHog uniquement si le visiteur a déjà accepté la mesure d'audience.
import { getChoice, startAnalytics } from "@/lib/analytics";

try {
  if (getChoice() === "yes") void startAnalytics();
} catch {
  /* jamais bloquant */
}
