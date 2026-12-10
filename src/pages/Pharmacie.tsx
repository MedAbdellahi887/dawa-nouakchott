import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Layout, LiveBadge } from '../components/Layout'
import { CheckIcon, ClockIcon, PinIcon, StoreIcon } from '../components/icons'
import { formatPrix, ilYa } from '../lib/format'
import { supabase, type Demande, type Pharmacie as PharmacieRow } from '../lib/supabase'

const CLE_STOCKAGE = 'dawa_pharmacie'

type Reponse = { disponible: boolean; prix: number | null }

function lireChoix(): string {
  try {
    return localStorage.getItem(CLE_STOCKAGE) ?? ''
  } catch {
    return ''
  }
}

function ecrireChoix(id: string) {
  try {
    if (id) localStorage.setItem(CLE_STOCKAGE, id)
    else localStorage.removeItem(CLE_STOCKAGE)
  } catch {
    /* stockage indisponible (navigation privée) : on ignore */
  }
}

export default function Pharmacie() {
  const [pharmacies, setPharmacies] = useState<PharmacieRow[]>([])
  const [pharmacieId, setPharmacieId] = useState<string>(lireChoix)
  const [demandes, setDemandes] = useState<Demande[]>([])
  const [chargement, setChargement] = useState(true)
  const [nouveaux, setNouveaux] = useState<Set<string>>(new Set())
  const [repondues, setRepondues] = useState<Map<string, Reponse>>(new Map())
  const [now, setNow] = useState(() => Date.now())
  const premierChargement = useRef(true)

  // Horloge pour "il y a X min"
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(t)
  }, [])

  // Pharmacies
  useEffect(() => {
    supabase
      .from('pharmacies')
      .select('*')
      .order('nom')
      .then(({ data }) => {
        if (!data) return
        setPharmacies(data as PharmacieRow[])
        // Choix mémorisé qui n'existe plus : on l'oublie
        setPharmacieId((id) => (id && !data.some((p) => p.id === id) ? '' : id))
      })
  }, [])

  // Demandes ouvertes + temps réel
  const chargerDemandes = useCallback(async () => {
    const { data } = await supabase
      .from('demandes')
      .select('*')
      .eq('statut', 'ouverte')
      .order('created_at', { ascending: false })
      .limit(50)
    setChargement(false)
    if (!data) return
    setNow(Date.now())
    setDemandes((avant) => {
      if (!premierChargement.current) {
        const connus = new Set(avant.map((d) => d.id))
        const arrives = data.filter((d) => !connus.has(d.id)).map((d) => d.id)
        if (arrives.length) setNouveaux((n) => new Set([...n, ...arrives]))
      }
      premierChargement.current = false
      return data as Demande[]
    })
  }, [])

  useEffect(() => {
    chargerDemandes()
    const channel = supabase
      .channel('demandes-ouvertes')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'demandes' }, () => chargerDemandes())
      .subscribe()
    // Filet de sécurité si le temps réel tarde (démarrage à froid, réseau mobile)
    const secours = setInterval(chargerDemandes, 10_000)
    return () => {
      clearInterval(secours)
      supabase.removeChannel(channel)
    }
  }, [chargerDemandes])

  // Réponses déjà données par la pharmacie choisie + temps réel (autre onglet, etc.)
  const chargerRepondues = useCallback(async () => {
    if (!pharmacieId) {
      setRepondues(new Map())
      return
    }
    const { data } = await supabase
      .from('reponses')
      .select('demande_id, disponible, prix')
      .eq('pharmacie_id', pharmacieId)
    if (!data) return
    setRepondues(new Map(data.map((r) => [r.demande_id as string, { disponible: r.disponible, prix: r.prix }])))
  }, [pharmacieId])

  useEffect(() => {
    chargerRepondues()
    if (!pharmacieId) return
    const channel = supabase
      .channel(`reponses-pharmacie-${pharmacieId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'reponses', filter: `pharmacie_id=eq.${pharmacieId}` },
        () => chargerRepondues(),
      )
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [pharmacieId, chargerRepondues])

  function choisir(id: string) {
    setPharmacieId(id)
    ecrireChoix(id)
  }

  function marquer(demandeId: string, r: Reponse) {
    setRepondues((m) => new Map(m).set(demandeId, r))
  }

  const pharmacie = pharmacies.find((p) => p.id === pharmacieId)

  return (
    <Layout titre="Pharmacie" action={<LiveBadge />}>
      <section className="rounded-2xl bg-white p-5 shadow-card">
        <label htmlFor="choix-pharmacie" className="font-semibold text-ink">
          Choisir une pharmacie (démo)
        </label>
        <div className="relative mt-2">
          <StoreIcon className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-brand-dark" />
          {/* ds-allow-native-select: liste demandée par le brief, sélecteur natif plus simple au doigt sur mobile */}
          <select
            id="choix-pharmacie"
            value={pharmacieId}
            onChange={(e) => choisir(e.target.value)}
            className="block h-14 w-full appearance-none rounded-xl border border-line bg-white pr-12 pl-12 text-lg font-semibold text-ink transition-colors focus:border-brand focus:ring-4 focus:ring-brand/15 focus:outline-none"
          >
            <option value="">Sélectionnez votre pharmacie…</option>
            {pharmacies.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nom} · {p.quartier}
              </option>
            ))}
          </select>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2 text-muted"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </div>
        {!pharmacie && (
          <p className="mt-3 text-sm text-muted">Choisissez une pharmacie pour pouvoir répondre aux demandes.</p>
        )}
      </section>

      <div className="mt-8 flex items-baseline justify-between">
        <h1 className="text-lg font-bold text-ink">Demandes ouvertes</h1>
        <p className="text-sm text-muted" aria-live="polite">
          {demandes.length} demande{demandes.length > 1 ? 's' : ''}
        </p>
      </div>

      {chargement ? (
        <div className="mt-3 grid gap-3" aria-hidden="true">
          {[0, 1].map((i) => (
            <div key={i} className="h-44 animate-pulse rounded-2xl bg-white shadow-card" />
          ))}
        </div>
      ) : demandes.length === 0 ? (
        <div className="mt-3 rounded-2xl border-2 border-dashed border-line p-8 text-center text-muted">
          Aucune demande pour l'instant. Les nouvelles demandes s'affichent ici automatiquement.
        </div>
      ) : (
        <ul className="mt-3 grid gap-3">
          {demandes.map((d) => (
            <CarteDemande
              key={d.id}
              demande={d}
              now={now}
              nouvelle={nouveaux.has(d.id)}
              pharmacieId={pharmacieId}
              reponse={repondues.get(d.id)}
              onRepondu={(r) => marquer(d.id, r)}
              onDoublon={chargerRepondues}
            />
          ))}
        </ul>
      )}
    </Layout>
  )
}

function CarteDemande({
  demande,
  now,
  nouvelle,
  pharmacieId,
  reponse,
  onRepondu,
  onDoublon,
}: {
  demande: Demande
  now: number
  nouvelle: boolean
  pharmacieId: string
  reponse: Reponse | undefined
  onRepondu: (r: Reponse) => void
  onDoublon: () => void
}) {
  const [prix, setPrix] = useState('')
  const [envoi, setEnvoi] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)

  const repondu = reponse !== undefined
  const bloque = repondu || envoi || !pharmacieId

  async function repondre(disponible: boolean) {
    setErreur(null)
    if (!pharmacieId) {
      setErreur("Choisissez d'abord votre pharmacie en haut de la page.")
      return
    }
    const montant = Number.parseInt(prix, 10)
    if (disponible && !(montant > 0)) {
      setErreur('Indiquez un prix en MRU pour signaler le médicament disponible.')
      return
    }
    setEnvoi(true)
    const valeur: Reponse = { disponible, prix: disponible ? montant : null }
    const { error } = await supabase
      .from('reponses')
      .insert({ demande_id: demande.id, pharmacie_id: pharmacieId, ...valeur })
    setEnvoi(false)
    if (!error) {
      onRepondu(valeur)
      return
    }
    if (error.code === '23505') {
      // Déjà répondu (contrainte unique) : on se resynchronise sans planter
      onDoublon()
      return
    }
    setErreur("La réponse n'a pas pu être envoyée. Réessayez.")
  }

  function soumettre(e: FormEvent) {
    e.preventDefault()
    repondre(true)
  }

  return (
    <li className={`card-enter rounded-2xl bg-white p-5 shadow-card ${nouvelle ? 'card-new' : ''}`}>
      <div className="flex items-start justify-between gap-3">
        <p className="min-w-0 text-2xl leading-tight font-extrabold tracking-tight break-words text-ink">
          {demande.medicament}
        </p>
        {nouvelle && !repondu && (
          <span className="shrink-0 rounded-full bg-brand-dark px-2.5 py-1 text-xs font-bold text-white">Nouveau</span>
        )}
      </div>
      <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
        {demande.quartier && (
          <span className="flex items-center gap-1.5">
            <PinIcon className="size-4" /> {demande.quartier}
          </span>
        )}
        <span className="flex items-center gap-1.5">
          <ClockIcon className="size-4" /> {ilYa(demande.created_at, now)}
        </span>
        {demande.patient_nom && <span>Pour {demande.patient_nom}</span>}
      </p>

      {repondu ? (
        <div className="card-enter mt-4 flex items-center justify-between gap-3 rounded-xl bg-brand-50 px-4 py-3">
          <span className="flex items-center gap-2 font-bold text-brand-darker">
            <span className="grid size-7 place-items-center rounded-full bg-brand text-white">
              <CheckIcon className="size-4" />
            </span>
            Répondu
          </span>
          <span className="text-sm font-semibold text-muted">
            {reponse.disponible ? `Disponible${reponse.prix ? ` · ${formatPrix(reponse.prix)}` : ''}` : 'Pas en stock'}
          </span>
        </div>
      ) : null}

      <form onSubmit={soumettre} className="mt-4 grid gap-3" aria-disabled={bloque}>
        <label className="block">
          <span className="sr-only">Prix en MRU pour {demande.medicament}</span>
          <div className="relative">
            <input
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              value={prix}
              onChange={(e) => setPrix(e.target.value)}
              placeholder="Prix"
              disabled={bloque}
              className="block h-14 w-full rounded-xl border border-line bg-white pr-16 pl-4 text-lg font-semibold text-ink transition-colors placeholder:font-normal placeholder:text-muted/70 focus:border-brand focus:ring-4 focus:ring-brand/15 focus:outline-none disabled:bg-canvas disabled:opacity-60"
            />
            <span className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 font-bold text-muted">
              MRU
            </span>
          </div>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="submit"
            disabled={bloque}
            className="h-14 rounded-xl bg-brand-dark text-lg font-bold text-white transition-colors hover:bg-brand-darker focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
          >
            Disponible
          </button>
          <button
            type="button"
            disabled={bloque}
            onClick={() => repondre(false)}
            className="h-14 rounded-xl border border-line bg-white text-lg font-bold text-ink transition-colors hover:bg-canvas focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
          >
            Pas en stock
          </button>
        </div>
        {erreur && (
          <p role="alert" className="rounded-xl bg-danger-50 px-4 py-3 text-sm font-medium text-danger">
            {erreur}
          </p>
        )}
      </form>
    </li>
  )
}
