import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { cwd } from 'node:process'
import { describe, expect, it, vi } from 'vitest'
import { demarrerMusique, volumeFondu } from './musique.js'
import reglages from './reglages.json'

// Fausse fenêtre : garde les écouteurs pour pouvoir simuler les gestes du joueur.
function fausseFenetre() {
  const ecouteurs = {}
  return {
    ecouteurs,
    addEventListener: (nom, f) => (ecouteurs[nom] = f),
    removeEventListener: (nom) => delete ecouteurs[nom],
  }
}
const geste = (surBouton = false) => ({ target: { closest: () => (surBouton ? {} : null) } })
const attendre = () => new Promise((fini) => setTimeout(fini))

describe('demarrerMusique', () => {
  it('joue tout de suite si le navigateur l\'accepte, sans rien écouter ensuite', async () => {
    const audio = { play: vi.fn().mockResolvedValue() }
    const fenetre = fausseFenetre()
    demarrerMusique(audio, fenetre)
    await attendre()
    expect(audio.play).toHaveBeenCalledTimes(1)
    expect(fenetre.ecouteurs).toEqual({})
  })

  it('réessaie au premier clic si la lecture automatique est refusée', async () => {
    const audio = { play: vi.fn().mockRejectedValueOnce(new Error('NotAllowedError')).mockResolvedValue() }
    const fenetre = fausseFenetre()
    demarrerMusique(audio, fenetre)
    await attendre()
    fenetre.ecouteurs.click(geste())
    await attendre()
    expect(audio.play).toHaveBeenCalledTimes(2)
    expect(fenetre.ecouteurs).toEqual({})
  })

  it('laisse le bouton de musique gérer son propre clic', async () => {
    const audio = { play: vi.fn().mockRejectedValue(new Error('NotAllowedError')) }
    const fenetre = fausseFenetre()
    demarrerMusique(audio, fenetre)
    fenetre.ecouteurs.click(geste(true))
    expect(audio.play).toHaveBeenCalledTimes(1)
  })

  it('retire ses écouteurs à la demande', () => {
    const fenetre = fausseFenetre()
    demarrerMusique({ play: () => Promise.reject(new Error('refus')) }, fenetre)()
    expect(fenetre.ecouteurs).toEqual({})
  })
})

describe('volumeFondu', () => {
  it('passe progressivement d\'un volume à l\'autre, sans dépasser', () => {
    expect(volumeFondu(0.6, 0.2, 0)).toBeCloseTo(0.6)
    expect(volumeFondu(0.6, 0.2, 0.5)).toBeCloseTo(0.4)
    expect(volumeFondu(0.6, 0.2, 3)).toBeCloseTo(0.2)
  })
})

describe('réglages de la musique', () => {
  const { fichier, volumeEcranTitre, volumeEnJeu, fonduSecondes } = reglages.musique

  it('désigne un fichier présent dans public/sons', () => {
    expect(existsSync(resolve(cwd(), 'public/sons', fichier))).toBe(true)
  })

  it('garde la musique audible mais plus basse après l\'écran titre', () => {
    expect(volumeEnJeu).toBeGreaterThan(0)
    expect(volumeEnJeu).toBeLessThan(volumeEcranTitre)
    expect(volumeEcranTitre).toBeLessThanOrEqual(1)
    expect(fonduSecondes).toBeGreaterThan(0)
  })
})
