import { Component, type ReactNode } from 'react'
import { SYMBOLE, SYMBOLE_VIEWBOX } from './marque'
import { tr } from '../lib/langue'

const CLE = 'dawa-recharge'

/** Un fichier JS d'un ancien déploiement n'existe plus sur le serveur. */
export function estErreurDeChargement(e: unknown): boolean {
  const m = e instanceof Error ? e.message : String(e)
  return /dynamically imported module|Importing a module script failed|error loading dynamically|module script/i.test(m)
}

/**
 * Recharge la page une seule fois (garde de 10 s) pour récupérer la nouvelle
 * version du site. Renvoie false si on vient déjà de recharger : on n'insiste pas.
 */
export function rechargerUneFois(): boolean {
  try {
    const avant = Number(sessionStorage.getItem(CLE) || 0)
    if (Date.now() - avant < 10_000) return false
    sessionStorage.setItem(CLE, String(Date.now()))
  } catch {
    /* stockage indisponible : on recharge quand même */
  }
  window.location.reload()
  return true
}

type Etat = { erreur: unknown }

/** Remplace la page blanche par un message clair et un bouton pour repartir. */
export class LimiteErreur extends Component<{ children: ReactNode }, Etat> {
  state: Etat = { erreur: null }

  static getDerivedStateFromError(erreur: unknown): Etat {
    return { erreur }
  }

  componentDidCatch(erreur: unknown) {
    if (estErreurDeChargement(erreur)) rechargerUneFois()
  }

  render() {
    if (!this.state.erreur) return this.props.children
    const miseAJour = estErreurDeChargement(this.state.erreur)
    return (
      <main className="grid min-h-dvh place-items-center bg-canvas px-5">
        <div className="card w-full max-w-md p-8 text-center">
          <svg viewBox={SYMBOLE_VIEWBOX} className="logo-symbole mx-auto size-12" aria-hidden="true">
            <path fillRule="evenodd" d={SYMBOLE} />
          </svg>
          <h1 className="mt-5 text-2xl font-extrabold text-ink">
            {miseAJour ? tr('Dawa vient d’être mis à jour', 'تم تحديث دواء') : tr('Un problème est survenu', 'حدثت مشكلة')}
          </h1>
          <p className="mt-2 text-muted">
            {miseAJour
              ? tr('Rechargez la page pour utiliser la nouvelle version. Vous restez connecté.', 'أعد تحميل الصفحة لاستخدام النسخة الجديدة. ستبقى متصلا.')
              : tr('Rechargez la page. Si le problème continue, revenez à l’accueil.', 'أعد تحميل الصفحة. إذا استمرت المشكلة، عد إلى الصفحة الرئيسية.')}
          </p>
          <div className="mt-6 grid gap-3">
            <button type="button" className="btn btn-primary btn-lg" onClick={() => window.location.reload()}>
              {tr('Recharger la page', 'أعد تحميل الصفحة')}
            </button>
            <a href="/" className="btn btn-ghost">
              {tr('Retour à l’accueil', 'العودة إلى الصفحة الرئيسية')}
            </a>
          </div>
        </div>
      </main>
    )
  }
}
