// Animation du séisme : fonctions pures du temps t (secondes depuis le début), faciles à tester.

import reglages from './reglages.json'

// Durées réglables dans reglages.json.
const { dureeSecondes, premiereRuptureSecondes, derniereRuptureSecondes } = reglages.seisme

export const DUREE_ANIMATION = dureeSecondes
/** Le stress monte progressivement jusqu'à la première rupture possible : rien ne casse avant d'être rouge. */
export const MONTEE = premiereRuptureSecondes
/** Durée du séisme côté backend (CalculateurStress.DUREE_SEISME). */
const DUREE_BACKEND = 10

const clamp = (v, min, max) => Math.min(max, Math.max(min, v))

/** Vert (taux 0) vers rouge (taux ≥ 1), en passant par le jaune et l'orange. */
export function couleurStress(taux) {
  const teinte = Math.round(120 * (1 - clamp(taux, 0, 1)))
  return `hsl(${teinte}, 80%, 42%)`
}

export function tauxAffiche(detail, t) {
  return detail.tauxStress * clamp(t / MONTEE, 0, 1)
}

/** Instant de la rupture dans l'animation : les 0 à 10 s du backend, placées dans la fenêtre des ruptures (même ordre). */
export function instantRupture(tempsRupture) {
  return premiereRuptureSecondes + clamp(tempsRupture / DUREE_BACKEND, 0, 1) * (derniereRuptureSecondes - premiereRuptureSecondes)
}

/** Durée de la chute d'un lien cassé, puis de son fondu (secondes). */
export const CHUTE = 0.5
export const FONDU = 0.4

/**
 * Apparence d'un lien à l'instant t : intact, puis (à sa rupture) il tombe en tournant légèrement et s'efface en fondu.
 * `dy` est en mètres vers le bas, `angle` en radians, `alpha` de 1 (opaque) à 0 (disparu).
 */
export function etatRupture(detail, t) {
  const intact = { casse: false, dy: 0, angle: 0, alpha: 1 }
  if (detail.tempsRupture == null) return intact
  const ecoule = t - instantRupture(detail.tempsRupture)
  if (ecoule < 0) return intact
  const avancement = clamp(ecoule / (CHUTE + FONDU), 0, 1)
  return {
    casse: true,
    dy: avancement * avancement,
    angle: 0.35 * avancement,
    alpha: ecoule < CHUTE ? 1 : clamp(1 - (ecoule - CHUTE) / FONDU, 0, 1),
  }
}

export function animationTerminee(t) {
  return t >= DUREE_ANIMATION
}

/** Décalage en pixels de l'écran, qui s'amortit jusqu'à la fin de l'animation. */
export function secousse(t) {
  if (animationTerminee(t)) return { dx: 0, dy: 0 }
  const amplitude = 5 * (1 - t / DUREE_ANIMATION)
  return { dx: amplitude * Math.sin(t * 35), dy: amplitude * 0.3 * Math.sin(t * 47 + 1) }
}
