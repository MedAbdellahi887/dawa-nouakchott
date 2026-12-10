import { useCallback, useEffect, useRef, useState } from 'react'
import { tr } from '../lib/langue'
import { CheckIcon, ClockIcon, NavigationIcon, PauseIcon, PhoneIcon, PinIcon, PlayIcon, UserIcon } from './icons'

/* L'interface de Dawa, en HTML, pour l'accueil (tasteskill : le produit montre
   son propre écran). Les pharmacies sont celles de la démo, les prix sont un exemple. */

type Ligne = { nom: string; quartier: string; quartierAr: string; distance: string; prix?: number }

const REPONSES: Ligne[] = [
  { nom: 'Pharmacie Al Amal', quartier: 'Tevragh Zeina', quartierAr: 'تفرغ زينة', distance: '1,2 km', prix: 350 },
  { nom: 'Pharmacie Ennour', quartier: 'Ksar', quartierAr: 'لكصر', distance: '2,4 km', prix: 400 },
  { nom: 'Pharmacie Essalam', quartier: 'Arafat', quartierAr: 'عرفات', distance: '5,1 km' },
]

const PAS = 1100 // une réponse arrive toutes les 1,1 s ; cycle complet 3,3 s

function useReduit() {
  const [reduit, setReduit] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const f = () => setReduit(mq.matches)
    mq.addEventListener('change', f)
    return () => mq.removeEventListener('change', f)
  }, [])
  return reduit
}

/** Écran patient : les réponses arrivent en boucle, avec un bouton pause. */
export function EcranPatient() {
  const reduit = useReduit()
  const [n, setN] = useState(REPONSES.length) // part de l'image finie, jamais d'écran vide
  const [attenue, setAttenue] = useState(false)
  const [pause, setPause] = useState(false)
  const debut = useRef(0)
  const minuterie = useRef<number | undefined>(undefined)

  const tic = useCallback(() => {
    setN((v) => {
      if (v < REPONSES.length) return v + 1
      // fin du cycle : la liste s'atténue puis se réécrit
      setAttenue(true)
      window.setTimeout(() => setAttenue(false), 250)
      return 1
    })
  }, [])

  const lancer = useCallback(() => {
    window.clearInterval(minuterie.current)
    debut.current = Date.now()
    minuterie.current = window.setInterval(tic, PAS)
  }, [tic])

  useEffect(() => {
    if (reduit || pause) {
      window.clearInterval(minuterie.current)
      if (reduit) setN(REPONSES.length)
      return
    }
    const t = window.setTimeout(lancer, 600) // repose 600 ms sur l'image finie
    return () => {
      window.clearTimeout(t)
      window.clearInterval(minuterie.current)
    }
  }, [reduit, pause, lancer])

  // Le pointeur qui entre relance le cycle depuis le début (pas dans les 800 premières ms)
  const relancer = () => {
    if (reduit || pause || Date.now() - debut.current < 800) return
    setN(1)
    lancer()
  }

  const visibles = REPONSES.slice(0, n)
  const dispo = visibles.filter((r) => r.prix).length

  return (
    <div className="relative" onPointerEnter={relancer} onFocus={relancer}>
      <div className="mx-auto w-full max-w-[22rem] rounded-[2.5rem] border border-line bg-canvas p-3 shadow-pop">
        <div className="overflow-hidden rounded-[2rem] bg-surface">
          <div className="flex items-center justify-between border-b border-line/70 px-5 py-3">
            <span className="font-display text-sm font-bold text-ink">Dawa</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-ink">
              <span className="live-dot size-1.5 rounded-full bg-brand text-brand" />
              {tr('En direct', 'مباشر')}
            </span>
          </div>
          <div className="px-5 pt-4 pb-5">
            <p className="text-sm text-muted">{tr('Vous cherchez', 'تبحث عن')}</p>
            <p className="font-display text-2xl font-extrabold text-ink">{tr('Amoxicilline 500 mg', 'أموكسيسيلين 500 ملغ')}</p>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
              <PinIcon className="size-4" /> {tr('Tevragh Zeina', 'تفرغ زينة')}
              <ClockIcon className="ms-2 size-4" /> {tr('à l’instant', 'الآن')}
            </p>
            <p className="mt-4 text-sm font-bold text-ink" aria-live="off">
              {tr(`${visibles.length} pharmacie${visibles.length > 1 ? 's ont' : ' a'} répondu, ${dispo} en stock`, `${visibles.length} صيدلية ردّت، ${dispo} متوفر`)}
            </p>
            <ul className={`app-list mt-3 grid min-h-[16.5rem] content-start gap-2.5 ${attenue ? 'is-reset' : ''}`}>
              {visibles.map((r, i) => (
                <li
                  key={r.nom + n}
                  className={`app-row rounded-2xl border p-3 ${i === 0 ? 'border-brand/40 bg-brand-50' : 'border-line bg-surface'}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-bold text-ink">{r.nom}</p>
                      <p className="text-xs text-muted">
                        {tr(r.quartier, r.quartierAr)} · {tr(r.distance, r.distance.replace(',', '.').replace('km', 'كم'))}
                      </p>
                    </div>
                    {r.prix ? (
                      <span className="shrink-0 font-display font-extrabold text-ink">
                        {r.prix} <span className="text-xs font-bold text-muted">{tr('MRU', 'أوقية')}</span>
                      </span>
                    ) : (
                      <span className="shrink-0 rounded-full bg-surface-2 px-2 py-0.5 text-xs font-bold text-muted">{tr('Pas en stock', 'غير متوفر')}</span>
                    )}
                  </div>
                  {i === 0 && (
                    <div className="mt-2.5 grid grid-cols-[1fr_auto] gap-2">
                      <span className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand-dark py-2 text-sm font-bold text-white">
                        <PhoneIcon className="size-4" /> {tr('Appeler', 'اتصل')}
                      </span>
                      <span className="grid size-9 place-items-center rounded-xl border border-line bg-surface text-ink">
                        <NavigationIcon className="size-4" />
                      </span>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      {!reduit && (
        <button
          type="button"
          onClick={() => setPause((v) => !v)}
          aria-pressed={pause}
          aria-label={pause ? tr('Reprendre l’animation', 'استئناف الحركة') : tr('Mettre l’animation en pause', 'إيقاف الحركة مؤقتا')}
          className="btn btn-secondary absolute end-2 bottom-2 size-11 min-h-11 rounded-full p-0 shadow-card sm:end-6"
        >
          {pause ? <PlayIcon className="size-4" /> : <PauseIcon className="size-4" />}
        </button>
      )}
    </div>
  )
}

/** Écran pharmacie, immobile : une demande et ses deux réponses possibles. */
export function EcranPharmacie() {
  return (
    <div className="mx-auto w-full max-w-md rounded-3xl border border-line bg-surface p-5 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-display text-2xl font-extrabold text-ink">{tr('Ventoline', 'فنتولين')}</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
            <span className="inline-flex items-center gap-1">
              <PinIcon className="size-4" /> {tr('Ksar · 2,3 km', 'لكصر · 2.3 كم')}
            </span>
            <span className="inline-flex items-center gap-1">
              <UserIcon className="size-4" /> Aminata
            </span>
          </p>
        </div>
        <span className="rounded-full bg-brand-dark px-2.5 py-1 text-xs font-bold text-white">{tr('Nouveau', 'جديد')}</span>
      </div>
      <div className="mt-4 flex h-12 items-center justify-between rounded-2xl border border-brand px-4 ring-4 ring-brand/15">
        <span className="font-display text-lg font-bold text-ink">300</span>
        <span className="font-bold text-muted">{tr('MRU', 'أوقية')}</span>
      </div>
      <div className="mt-3 flex gap-2">
        {[150, 300, 500].map((v) => (
          <span key={v} className={`chip min-h-9 text-sm ${v === 300 ? 'border-brand bg-brand-50 text-brand-ink' : ''}`}>
            {v}
          </span>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <span className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-2xl bg-brand-dark font-bold text-white">
          <CheckIcon className="size-4" /> {tr('Disponible', 'متوفر')}
        </span>
        <span className="inline-flex min-h-11 items-center justify-center rounded-2xl border border-line font-bold text-ink">{tr('Pas en stock', 'غير متوفر')}</span>
      </div>
    </div>
  )
}
