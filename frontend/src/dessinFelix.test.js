import { describe, expect, it, vi } from 'vitest'
import { chargerImagesFelix, dessinerFelix, positionFelix } from './dessinFelix.js'
import reglages from './reglages.json'

// Faux contexte 2D : tout appel est accepté, drawImage et fill sont observés.
function faussContexte() {
  const appels = { drawImage: vi.fn(), translate: vi.fn(), fill: vi.fn() }
  const ctx = new Proxy({}, { get: (_, nom) => appels[nom] ?? (() => {}), set: () => true })
  return { ctx, appels }
}

const position = { x: 500, sol: 600, taille: 150 }
const image = { width: 300, height: 450 }

describe('positionFelix', () => {
  const niveau = { largeurZone: 5, hauteurZone: 10 }
  const espace = { largeur: 1280, hauteur: 800 }
  const origine = { x: 440, y: 0 }

  it('atteint la hauteur réglée sur un grand écran', () => {
    expect(positionFelix(niveau, 80, origine, espace).taille).toBe(reglages.felix.hauteurMaxPixels)
    expect(reglages.felix.hauteurMaxPixels).toBeGreaterThanOrEqual(260)
  })

  it('ne recouvre pas la zone de construction, quelle que soit l\'échelle', () => {
    for (const echelle of [30, 50, 65, 80]) {
      const { x, taille } = positionFelix(niveau, echelle, origine, espace)
      const demiLargeur = (taille * 303) / 450 / 2
      expect(x - demiLargeur).toBeGreaterThan(origine.x + niveau.largeurZone * echelle)
    }
  })
})

describe('dessinerFelix', () => {
  it('pose l\'image les pieds sur le sol, centrée, à la taille demandée et sans la déformer', () => {
    const { ctx, appels } = faussContexte()
    dessinerFelix(ctx, position, 'inquiet', 0, image)
    expect(appels.translate).toHaveBeenCalledWith(500, 600)
    expect(appels.drawImage).toHaveBeenCalledWith(image, -50, -150, 100, 150)
    expect(appels.fill).not.toHaveBeenCalled()
  })

  it('fait sauter Félix quand il est content', () => {
    const { ctx, appels } = faussContexte()
    dessinerFelix(ctx, position, 'content', 0.25, image)
    expect(appels.translate.mock.calls[0][1]).toBeLessThan(600)
  })

  it('garde le dessin de secours tant que l\'image manque', () => {
    const { ctx, appels } = faussContexte()
    dessinerFelix(ctx, position, 'decourage')
    expect(appels.drawImage).not.toHaveBeenCalled()
    expect(appels.fill).toHaveBeenCalled()
  })

  it('ne bloque pas le dessin hors navigateur', async () => {
    await expect(chargerImagesFelix()).resolves.toBeDefined()
  })
})
