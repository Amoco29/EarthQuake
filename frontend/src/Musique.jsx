import { useEffect, useState } from 'react'
import { demarrerMusique, volumeFondu } from './musique.js'
import reglages from './reglages.json'

const { fichier, volumeEcranTitre, volumeEnJeu, fonduSecondes } = reglages.musique

/** Musique en boucle pendant tout le jeu, plus basse hors de l'écran titre, avec un bouton pour la couper. */
export default function Musique({ surTitre }) {
  const [audio] = useState(() => {
    const a = new Audio(`/sons/${fichier}`)
    a.loop = true
    a.volume = volumeEcranTitre
    return a
  })
  const [enMarche, setEnMarche] = useState(false)

  useEffect(() => {
    const suivre = () => setEnMarche(!audio.paused)
    audio.addEventListener('play', suivre)
    audio.addEventListener('pause', suivre)
    const arreter = demarrerMusique(audio, window)
    return () => {
      arreter()
      audio.removeEventListener('play', suivre)
      audio.removeEventListener('pause', suivre)
      audio.pause()
    }
  }, [audio])

  useEffect(() => {
    const depart = audio.volume
    const cible = surTitre ? volumeEcranTitre : volumeEnJeu
    const debut = performance.now()
    const minuterie = setInterval(() => {
      const avancement = (performance.now() - debut) / (fonduSecondes * 1000)
      audio.volume = volumeFondu(depart, cible, avancement)
      if (avancement >= 1) clearInterval(minuterie)
    }, 50)
    return () => clearInterval(minuterie)
  }, [audio, surTitre])

  return (
    <button className="bouton-musique" onClick={() => (audio.paused ? audio.play().catch(() => {}) : audio.pause())}>
      {enMarche ? '🔊 Couper la musique' : '🔇 Activer la musique'}
    </button>
  )
}
