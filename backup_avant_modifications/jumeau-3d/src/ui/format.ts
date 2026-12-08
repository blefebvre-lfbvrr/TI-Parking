import type { LinkStatus } from '../data/parking/types';

export const fmtTime = (t: number | null) => (t ? new Date(t).toLocaleTimeString('fr-FR') : '—');

export const fmtNum = (v: number | undefined, d: number) =>
  v === undefined ? '—' : v.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });

// Libellés repris de page.html, plus les états propres à l'application
export const LINK_LABEL: Record<LinkStatus, { text: string; cls: string }> = {
  demo: { text: 'Mode démonstration · données simulées', cls: 'chip-demo' },
  connecting: { text: 'Connexion…', cls: 'chip-neutral' },
  connected: { text: 'Connecté · NodeMCU ESP8266', cls: 'chip-ok' },
  waiting: { text: 'En attente de la carte Arduino', cls: 'chip-warn' },
  stale: { text: 'Carte Arduino muette · données anciennes', cls: 'chip-warn' },
  lost: { text: 'Liaison Wi-Fi perdue', cls: 'chip-ko' },
};
