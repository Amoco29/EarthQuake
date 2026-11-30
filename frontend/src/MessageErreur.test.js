import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import MessageErreur from './MessageErreur.jsx'

describe('MessageErreur', () => {
  it('montre au joueur le message seul, sans code ni statut HTTP', () => {
    const erreur = { codeErreur: 'BUD-001', status: 400, message: 'Budget dépassé.' }
    expect(renderToStaticMarkup(createElement(MessageErreur, { erreur }))).toBe('<p role="alert" class="erreur">Budget dépassé.</p>')
  })
})
