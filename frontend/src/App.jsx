import { useCallback, useEffect, useState } from 'react'
import { chargerMateriaux, chargerNiveaux } from './api.js'
import EcranTitre from './EcranTitre.jsx'
import EcranCarte from './EcranCarte.jsx'
import EcranNiveau from './EcranNiveau.jsx'
import { estTutoriel } from './progression.js'
import MessageErreur from './MessageErreur.jsx'
import Musique from './Musique.jsx'

function App() {
  const [donnees, setDonnees] = useState(null) // { niveaux, materiaux }
  const [erreur, setErreur] = useState(null)
  const [niveauOuvert, setNiveauOuvert] = useState(null) // null = on est sur la carte
  const [scores, setScores] = useState({}) // état du jeu en mémoire : perdu au rechargement de la page
  const [titreVu, setTitreVu] = useState(false)
  const [affichage, setAffichage] = useState({ regle: true, pointilles: true }) // choisi dans les réglages
  const [tutoVu, setTutoVu] = useState(false) // proposition du tutoriel déjà traitée (en mémoire aussi)

  const charger = useCallback(() => {
    setErreur(null)
    Promise.all([chargerNiveaux(), chargerMateriaux()])
      .then(([niveaux, materiaux]) => setDonnees({ niveaux, materiaux }))
      .catch(setErreur)
  }, [])

  useEffect(() => {
    charger()
  }, [charger])

  const enregistrerVictoire = useCallback(
    (id, score) => {
      if (estTutoriel(donnees.niveaux.find((n) => n.id === id))) return // le tutoriel ne compte pas
      setScores((s) => ({ ...s, [id]: Math.max(s[id] ?? 0, score) }))
    },
    [donnees],
  )

  function ecran() {
    if (erreur) {
      return (
        <main>
          <h1>EarthQuake Faker</h1>
          <MessageErreur erreur={erreur} />
          <button onClick={charger}>Réessayer</button>
        </main>
      )
    }
    if (!donnees) return <main>Chargement…</main>

    if (!titreVu) return <EcranTitre onJouer={() => setTitreVu(true)} />

    if (niveauOuvert === null) {
      return (
        <EcranCarte
          niveaux={donnees.niveaux}
          scores={scores}
          tutoVu={tutoVu}
          onTutoVu={() => setTutoVu(true)}
          onChoisir={setNiveauOuvert}
        />
      )
    }

    const index = donnees.niveaux.findIndex((n) => n.id === niveauOuvert)
    return (
      <EcranNiveau
        key={niveauOuvert}
        id={niveauOuvert}
        materiaux={donnees.materiaux}
        affichage={affichage}
        suivantId={donnees.niveaux[index + 1]?.id ?? null}
        onRetour={() => setNiveauOuvert(null)}
        onVictoire={enregistrerVictoire}
        onChoisirNiveau={setNiveauOuvert}
      />
    )
  }

  // La musique reste montée d'un écran à l'autre : elle ne repart pas de zéro.
  return (
    <>
      {ecran()}
      <Musique surTitre={!titreVu} affichage={affichage} onAffichage={(cle) => setAffichage((a) => ({ ...a, [cle]: !a[cle] }))} />
    </>
  )
}

export default App
