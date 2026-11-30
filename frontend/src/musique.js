// Musique de fond : démarrage et fondu, hors de React pour être testables.

export function volumeFondu(depart, cible, avancement) {
  return depart + (cible - depart) * Math.min(1, Math.max(0, avancement))
}

/**
 * Lance la musique. Les navigateurs refusent souvent la lecture avant un premier geste du joueur : on réessaie alors au
 * premier clic ou à la première touche (sauf sur le bouton de musique, qui s'en charge). Renvoie de quoi arrêter d'écouter.
 */
export function demarrerMusique(audio, fenetre) {
  const arreter = () => {
    fenetre.removeEventListener('click', essayer)
    fenetre.removeEventListener('keydown', essayer)
  }
  function essayer(e) {
    if (e?.target?.closest?.('.bouton-musique')) return
    audio.play().then(arreter, () => {})
  }
  fenetre.addEventListener('click', essayer)
  fenetre.addEventListener('keydown', essayer)
  essayer()
  return arreter
}
