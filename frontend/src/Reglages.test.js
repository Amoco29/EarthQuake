import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import Reglages from './Reglages.jsx'

const rendu = (enMarche) => renderToStaticMarkup(createElement(Reglages, { enMarche, onBasculer: () => {} }))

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
})
