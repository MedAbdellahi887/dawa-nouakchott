import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Layout, LiveBadge } from '../components/Layout'
import { PhoneIcon, PinIcon, PlusIcon } from '../components/icons'
import { formatPrix, QUARTIERS, telHref } from '../lib/format'
import { supabase, type Demande, type ReponseDetail } from '../lib/supabase'

const inputClass =
  'mt-2 block h-14 w-full rounded-xl border border-line bg-white px-4 text-lg text-ink placeholder:text-muted/70 transition-colors focus:border-brand focus:ring-4 focus:ring-brand/15 focus:outline-none'

export default function Patient() {
  const [params, setParams] = useSearchParams()
  const demandeId = params.get('demande')

  return (
    <Layout titre="Patient">
      {demandeId ? (
        <Suivi demandeId={demandeId} onNouvelle={() => setParams({})} />
      ) : (
        <Formulaire onCree={(id) => setParams({ demande: id })} />
      )}
    </Layout>
  )
}

function Formulaire({ onCree }: { onCree: (id: string) => void }) {
  const [nom, setNom] = useState('')
  const [medicament, setMedicament] = useState('')
  const [quartier, setQuartier] = useState(QUARTIERS[0])
  const [envoi, setEnvoi] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)

  async function envoyer(e: FormEvent) {
    e.preventDefault()
    if (!medicament.trim()) {
      setErreur('Indiquez le nom du médicament.')
      return
    }
    setEnvoi(true)
    setErreur(null)
    const { data, error } = await supabase
      .from('demandes')
      .insert({ medicament: medicament.trim(), quartier, patient_nom: nom.trim() || null })
      .select('id')
      .single()
    setEnvoi(false)
    if (error || !data) {
      setErreur("La demande n'a pas pu être envoyée. Vérifiez votre connexion et réessayez.")
      return
    }
    onCree(data.id)
  }

  return (
    <div className="card-enter">
      <h1 className="text-3xl font-extrabold tracking-tight text-ink">Quel médicament cherchez-vous ?</h1>
      <p className="mt-2 text-muted">Les pharmacies de Nouakchott reçoivent votre demande tout de suite.</p>

      <form onSubmit={envoyer} className="mt-8 grid gap-5 rounded-2xl bg-white p-5 shadow-card" noValidate>
        <label className="block">
          <span className="font-semibold text-ink">Médicament</span>
          <input
            className={inputClass}
            value={medicament}
            onChange={(e) => setMedicament(e.target.value)}
            placeholder="Ex. Amoxicilline 500 mg"
            autoComplete="off"
            required
            aria-invalid={erreur !== null && !medicament.trim()}
            autoFocus
          />
        </label>

        <fieldset>
          <legend className="font-semibold text-ink">Quartier</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {QUARTIERS.map((q) => (
              <label key={q} className="cursor-pointer">
                <input
                  type="radio"
                  name="quartier"
                  value={q}
                  checked={quartier === q}
                  onChange={() => setQuartier(q)}
                  className="peer sr-only"
                />
                <span className="flex min-h-11 items-center rounded-full border border-line bg-white px-4 font-semibold text-ink transition-colors peer-checked:border-brand peer-checked:bg-brand-50 peer-checked:text-brand-darker peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand hover:border-brand">
                  {q}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <label className="block">
          <span className="font-semibold text-ink">
            Votre nom <span className="font-normal text-muted">(facultatif)</span>
          </span>
          <input
            className={inputClass}
            value={nom}
            onChange={(e) => setNom(e.target.value)}
            placeholder="Ex. Aminata"
            autoComplete="given-name"
          />
        </label>

        {erreur && (
          <p role="alert" className="rounded-xl bg-danger-50 px-4 py-3 font-medium text-danger">
            {erreur}
          </p>
        )}

        <button
          type="submit"
          disabled={envoi}
          className="h-16 rounded-2xl bg-brand text-xl font-bold text-white shadow-card transition-colors hover:bg-brand-dark focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand active:scale-[0.99] disabled:opacity-60"
        >
          {envoi ? 'Envoi…' : 'Envoyer ma demande'}
        </button>
      </form>
    </div>
  )
}

function trier(reponses: ReponseDetail[]): ReponseDetail[] {
  return [...reponses].sort((a, b) => {
    if (a.disponible !== b.disponible) return a.disponible ? -1 : 1
    return (a.prix ?? Infinity) - (b.prix ?? Infinity)
  })
}

function Suivi({ demandeId, onNouvelle }: { demandeId: string; onNouvelle: () => void }) {
  const [demande, setDemande] = useState<Demande | null>(null)
  const [reponses, setReponses] = useState<ReponseDetail[]>([])
  const [introuvable, setIntrouvable] = useState(false)
  const [nouveaux, setNouveaux] = useState<Set<string>>(new Set())
  const premierChargement = useRef(true)

  const chargerReponses = useCallback(async () => {
    const { data } = await supabase.from('reponses_detail').select('*').eq('demande_id', demandeId)
    if (!data) return
    setReponses((avant) => {
      if (!premierChargement.current) {
        const connus = new Set(avant.map((r) => r.id))
        const arrives = data.filter((r) => !connus.has(r.id)).map((r) => r.id)
        if (arrives.length) setNouveaux((n) => new Set([...n, ...arrives]))
      }
      premierChargement.current = false
      return trier(data as ReponseDetail[])
    })
  }, [demandeId])

  useEffect(() => {
    premierChargement.current = true
    setReponses([])
    setNouveaux(new Set())
    supabase
      .from('demandes')
      .select('*')
      .eq('id', demandeId)
      .maybeSingle()
      .then(({ data }) => {
        if (data) setDemande(data as Demande)
        else setIntrouvable(true)
      })
    chargerReponses()

    const channel = supabase
      .channel(`reponses-${demandeId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'reponses', filter: `demande_id=eq.${demandeId}` },
        () => chargerReponses(),
      )
      .subscribe()
    // Filet de sécurité si le temps réel tarde (démarrage à froid, réseau mobile)
    const secours = setInterval(chargerReponses, 10_000)

    return () => {
      clearInterval(secours)
      supabase.removeChannel(channel)
    }
  }, [demandeId, chargerReponses])

  if (introuvable) {
    return (
      <div className="rounded-2xl bg-white p-6 text-center shadow-card">
        <p className="text-lg font-semibold text-ink">Cette demande est introuvable.</p>
        <button
          onClick={onNouvelle}
          className="mt-4 h-14 w-full rounded-2xl bg-brand-dark text-lg font-bold text-white hover:bg-brand-darker"
        >
          Faire une nouvelle demande
        </button>
      </div>
    )
  }

  const dispo = reponses.filter((r) => r.disponible).length

  return (
    <div>
      <section className="card-enter rounded-2xl bg-white p-5 shadow-card">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-semibold text-muted">Votre demande</p>
          <LiveBadge />
        </div>
        <p className="mt-2 text-2xl font-extrabold tracking-tight text-ink">{demande?.medicament ?? '…'}</p>
        {demande?.quartier && (
          <p className="mt-1 flex items-center gap-1.5 text-muted">
            <PinIcon className="size-4" /> {demande.quartier}
          </p>
        )}

        <div className="mt-5 flex items-center gap-4 rounded-xl bg-brand-50 p-4">
          <div className="radar relative size-10 shrink-0" aria-hidden="true">
            <span />
            <span />
            <span />
            <i className="absolute inset-3 rounded-full bg-brand" />
          </div>
          <div aria-live="polite">
            <p className="font-bold text-brand-darker">Demande envoyée</p>
            <p className="text-sm">
              <span className="t-shimmer" data-text="Les pharmacies répondent…">
                Les pharmacies répondent…
              </span>
            </p>
          </div>
        </div>
      </section>

      <div className="mt-8 flex items-baseline justify-between">
        <h2 className="text-lg font-bold text-ink">Réponses</h2>
        <p className="text-sm text-muted" aria-live="polite">
          {reponses.length === 0
            ? 'En attente'
            : `${reponses.length} réponse${reponses.length > 1 ? 's' : ''} · ${dispo} disponible${dispo > 1 ? 's' : ''}`}
        </p>
      </div>

      {reponses.length === 0 ? (
        <div className="mt-3 rounded-2xl border-2 border-dashed border-line p-8 text-center text-muted">
          Les réponses apparaîtront ici automatiquement, sans recharger la page.
        </div>
      ) : (
        <ul className="mt-3 grid gap-3">
          {reponses.map((r) => (
            <li
              key={r.id}
              className={`card-enter rounded-2xl bg-white p-4 shadow-card ${nouveaux.has(r.id) ? 'card-new' : ''} ${r.disponible ? '' : 'opacity-80'}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p data-nom className="text-lg leading-snug font-bold text-ink">
                    {r.pharmacie_nom}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-sm text-muted">
                    <PinIcon className="size-4" /> {r.pharmacie_quartier}
                  </p>
                </div>
              </div>
              <div className="mt-3">
                {r.disponible ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 text-sm font-bold text-brand-darker">
                    <span className="size-2 rounded-full bg-brand" aria-hidden="true" />
                    Disponible{r.prix ? ` · ${formatPrix(r.prix)}` : ''}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-canvas px-3 py-1.5 text-sm font-bold text-muted">
                    <span className="size-2 rounded-full bg-muted/50" aria-hidden="true" />
                    Pas en stock
                  </span>
                )}
              </div>
              {r.pharmacie_telephone && (
                <a
                  href={telHref(r.pharmacie_telephone)}
                  className={`mt-4 flex h-12 items-center justify-center gap-2 rounded-xl font-bold transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                    r.disponible
                      ? 'bg-brand-dark text-white hover:bg-brand-darker'
                      : 'border border-line text-ink hover:bg-canvas'
                  }`}
                >
                  <PhoneIcon className="size-5" />
                  Appeler
                </a>
              )}
            </li>
          ))}
        </ul>
      )}

      <button
        onClick={onNouvelle}
        className="mt-8 flex h-14 w-full items-center justify-center gap-2 rounded-2xl border border-line bg-white text-lg font-bold text-ink shadow-card transition-colors hover:border-brand hover:bg-brand-50 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        <PlusIcon className="size-5" />
        Nouvelle demande
      </button>
    </div>
  )
}
