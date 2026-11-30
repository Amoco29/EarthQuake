import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import Reglages from './Reglages.jsx'

const rendu = (enMarche, affichage = { regle: true, pointilles: true }) =>
  renderToStaticMarkup(createElement(Reglages, { enMarche, onBasculer: () => {}, affichage, onAffichage: () => {} }))

describe('Reglages', () => {
  it('montre le bouton Réglages et une fenêtre fermée au départ', () => {
    const html = rendu(true)
    expect(html).toContain('⚙ Réglages</button>')
    expect(html).toMatch(/<dialog(?![^>]* open)[^>]*aria-labelledby="titre-reglages"/)
    expect(html).toContain('Fermer')
  })

  it('propose de couper la musique quand elle joue, de l\'activer sinon', () => {
    expect(rendu(true)).toContain('aria-label="Couper la musique">Couper</button>')
    expect(rendu(false)).toContain('aria-label="Activer la musique">Activer</button>')
  })

  it('propose de masquer ou d\'afficher la règle et les pointillés, chacun séparément', () => {
    const html = rendu(true, { regle: true, pointilles: false })
    expect(html).toContain('aria-label="Masquer la règle de hauteur">Masquer</button>')
    expect(html).toContain('aria-label="Afficher les pointillés">Afficher</button>')
  })
})
