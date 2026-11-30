import { useRef } from 'react'

/** Bouton « Réglages » et sa fenêtre (dialog natif : Échap la ferme et le jeu est inactif derrière). */
const AFFICHAGES = [
  { cle: 'regle', titre: 'Règle de hauteur', nom: 'la règle de hauteur' },
  { cle: 'pointilles', titre: 'Pointillés', nom: 'les pointillés' },
]

export default function Reglages({ enMarche, onBasculer, affichage, onAffichage }) {
  const fenetre = useRef(null)
  return (
    <>
      <button className="bouton-reglages" onClick={() => fenetre.current.showModal()}>
        ⚙ Réglages
      </button>
      {/* stopPropagation : Ctrl+Z dans la fenêtre ne doit pas annuler un lien derrière elle */}
      <dialog ref={fenetre} className="boite reglages" aria-labelledby="titre-reglages" onKeyDown={(e) => e.stopPropagation()}>
        <h2 id="titre-reglages">Réglages</h2>
        <p>
          <span>Musique</span>
          {/* classe bouton-musique : ce clic ne compte pas comme « premier geste » qui lance la musique (musique.js) */}
          <button className="bouton-musique" onClick={onBasculer} aria-label={enMarche ? 'Couper la musique' : 'Activer la musique'}>
            {enMarche ? 'Couper' : 'Activer'}
          </button>
        </p>
        {AFFICHAGES.map(({ cle, titre, nom }) => {
          const action = affichage[cle] ? 'Masquer' : 'Afficher'
          return (
            <p key={cle}>
              <span>{titre}</span>
              <button onClick={() => onAffichage(cle)} aria-label={`${action} ${nom}`}>
                {action}
              </button>
            </p>
          )
        })}
        <form method="dialog">
          <button>Fermer</button>
        </form>
      </dialog>
    </>
  )
}
