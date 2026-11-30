export default function MessageErreur({ erreur }) {
  if (!erreur) return null
  return (
    <p role="alert" className="erreur">
      {erreur.message}
    </p>
  )
}
