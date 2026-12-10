import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import type { Repere } from '../components/Carte'
import { Carte } from '../components/CarteLazy'
import { AnimatedNumber, Segmented, SuccessCheck, useToast, vibrer } from '../components/effets'
import { Medicament3D } from '../components/Medicament3D'
import { Layout, LiveBadge } from '../components/Layout'
import { CheckIcon, ClockIcon, InboxIcon, ListIcon, MapIcon, PinIcon, PowerIcon, UserIcon } from '../components/icons'
import { useAuth } from '../lib/auth'
import { centreQuartier, distanceKm, formatDistance, formatPrix, ilYa, point } from '../lib/format'
import { PHARMACIE_COLS, supabase, type Demande, type Pharmacie as PharmacieRow } from '../lib/supabase'

type Reponse = { disponible: boolean; prix: number | null; created_at: string }
type Onglet = 'a-traiter' | 'repondues'
type Vue = 'liste' | 'carte'

export default function Pharmacie() {
  const { profil } = useAuth()
  const pharmacieId = profil?.pharmacie_id ?? ''
  const [pharmacie, setPharmacie] = useState<PharmacieRow | null>(null)
  const [demandes, setDemandes] = useState<Demande[]>([])
  const [chargement, setChargement] = useState(true)
  const [nouveaux, setNouveaux] = useState<Set<string>>(new Set())
  const [repondues, setRepondues] = useState<Map<string, Reponse>>(new Map())
  const [onglet, setOnglet] = useState<Onglet>('a-traiter')
  const [vue, setVue] = useState<Vue>('liste')
  const [actif, setActif] = useState<string | null>(null)
  const [basculeEnCours, setBasculeEnCours] = useState(false)
  const [now, setNow] = useState(() => Date.now())
  const premier = useRef(true)
  const connus = useRef<Set<string>>(new Set())
  const { notifier } = useToast()

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(t)
  }, [])

  // Ma pharmacie
  useEffect(() => {
    if (!pharmacieId) return
    supabase
      .from('pharmacies')
      .select(PHARMACIE_COLS)
      .eq('id', pharmacieId)
      .maybeSingle()
      .then(({ data }) => setPharmacie((data as PharmacieRow | null) ?? null))
  }, [pharmacieId])

  // Demandes ouvertes + temps réel (nouvelles demandes, clôtures)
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
    const liste = data as Demande[]
    const arrives = liste.filter((d) => !connus.current.has(d.id))
    if (!premier.current && arrives.length) {
      setNouveaux((n) => new Set([...n, ...arrives.map((d) => d.id)]))
      const d = arrives[0]
      notifier(
        arrives.length > 1 ? `${arrives.length} nouvelles demandes` : `Nouvelle demande : ${d.medicament}`,
        d.quartier ? `Patient à ${d.quartier}` : undefined,
      )
      vibrer()
    }
    connus.current = new Set(liste.map((d) => d.id))
    premier.current = false
    setDemandes(liste)
  }, [notifier])

  useEffect(() => {
    chargerDemandes()
    const channel = supabase
      .channel('demandes-ouvertes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'demandes' }, () => chargerDemandes())
      .subscribe()
    // Filet de sécurité si le temps réel tarde (démarrage à froid, réseau mobile)
    const secours = setInterval(chargerDemandes, 10_000)
    return () => {
      clearInterval(secours)
      supabase.removeChannel(channel)
    }
  }, [chargerDemandes])

  // Mes réponses
  const chargerRepondues = useCallback(async () => {
    if (!pharmacieId) return
    const { data } = await supabase
      .from('reponses')
      .select('demande_id, disponible, prix, created_at')
      .eq('pharmacie_id', pharmacieId)
    if (!data) return
    setRepondues(
      new Map(data.map((r) => [r.demande_id as string, { disponible: r.disponible, prix: r.prix, created_at: r.created_at }])),
    )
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

  async function basculerOuverture() {
    if (!pharmacie) return
    const valeur = !pharmacie.ouverte
    setBasculeEnCours(true)
    setPharmacie({ ...pharmacie, ouverte: valeur })
    const { error } = await supabase.from('pharmacies').update({ ouverte: valeur }).eq('id', pharmacie.id)
    if (error) setPharmacie({ ...pharmacie, ouverte: !valeur })
    setBasculeEnCours(false)
  }

  const maPosition = useMemo(
    () => (pharmacie ? (point(pharmacie.latitude, pharmacie.longitude) ?? centreQuartier(pharmacie.quartier)) : null),
    [pharmacie],
  )

  const distanceDe = useCallback(
    (d: Demande): number | null => {
      const p = point(d.latitude, d.longitude) ?? centreQuartier(d.quartier)
      return maPosition && p ? distanceKm(maPosition, p) : null
    },
    [maPosition],
  )

  const aTraiter = useMemo(() => demandes.filter((d) => !repondues.has(d.id)), [demandes, repondues])
  const dejaRepondues = useMemo(() => demandes.filter((d) => repondues.has(d.id)), [demandes, repondues])
  const visibles = onglet === 'a-traiter' ? aTraiter : dejaRepondues

  const debutJour = new Date()
  debutJour.setHours(0, 0, 0, 0)
  const reponsesDuJour = [...repondues.values()].filter((r) => new Date(r.created_at) >= debutJour).length

  const reperes: Repere[] = useMemo(() => {
    const liste: Repere[] = []
    if (maPosition && pharmacie)
      liste.push({ id: 'moi', ...maPosition, type: 'pharmacie', label: 'Ma pharmacie', titre: pharmacie.nom })
    for (const d of visibles) {
      const p = point(d.latitude, d.longitude) ?? centreQuartier(d.quartier)
      if (p) liste.push({ id: d.id, ...p, type: 'demande', label: d.medicament, titre: `Demande : ${d.medicament}` })
    }
    return liste
  }, [visibles, maPosition, pharmacie])

  // Compteur dans le titre de l'onglet : utile quand la pharmacie a plusieurs onglets ouverts
  useEffect(() => {
    document.title = aTraiter.length ? `(${aTraiter.length}) Dawa · Espace pharmacie` : 'Dawa · Espace pharmacie'
    return () => {
      document.title = 'Dawa · Trouvez votre médicament à Nouakchott'
    }
  }, [aTraiter.length])

  function marquer(demandeId: string, r: Omit<Reponse, 'created_at'>) {
    setRepondues((m) => new Map(m).set(demandeId, { ...r, created_at: new Date().toISOString() }))
  }

  if (!pharmacieId) {
    return (
      <Layout titre="Pharmacie">
        <div className="card p-6 text-center">
          <p className="text-lg font-bold text-ink">Aucune pharmacie n’est liée à ce compte.</p>
          <p className="mt-1 text-muted">Créez un compte pharmacie en choisissant ou en ajoutant votre pharmacie.</p>
        </div>
      </Layout>
    )
  }

  return (
    <Layout titre="Espace pharmacie" large>
      <div className="lg:grid lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:items-start lg:gap-8">
        {/* Colonne gauche : identité, statut, chiffres */}
        <aside className="grid gap-4 lg:sticky lg:top-24">
          <section className="card p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-muted">Votre pharmacie</p>
                <h1 className="mt-1 text-2xl leading-tight font-extrabold tracking-tight text-ink">{pharmacie?.nom ?? '…'}</h1>
                {pharmacie && (
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
                    <PinIcon className="size-4" /> {pharmacie.quartier}
                  </p>
                )}
              </div>
              <LiveBadge />
            </div>

            {pharmacie && (
              <button
                type="button"
                role="switch"
                aria-checked={pharmacie.ouverte}
                onClick={basculerOuverture}
                disabled={basculeEnCours}
                className="mt-5 flex w-full items-center gap-3 rounded-xl border border-line p-3 text-left transition-colors hover:bg-surface-2 focus-visible:outline-3 focus-visible:outline-brand disabled:opacity-60"
              >
                <span
                  className={`grid size-10 shrink-0 place-items-center rounded-xl ${pharmacie.ouverte ? 'bg-brand-50 text-brand-ink' : 'bg-surface-2 text-muted'}`}
                >
                  <PowerIcon className="size-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-bold text-ink">{pharmacie.ouverte ? 'Ouverte' : 'Fermée'}</span>
                  <span className="block text-sm text-muted">
                    {pharmacie.ouverte ? 'Les patients vous voient ouverte' : 'Les patients vous voient fermée'}
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${pharmacie.ouverte ? 'bg-brand-dark' : 'bg-line'}`}
                >
                  <span
                    className={`absolute top-1 left-1 size-5 rounded-full bg-surface shadow-card transition-transform ${pharmacie.ouverte ? 'translate-x-5' : ''}`}
                  />
                </span>
              </button>
            )}
          </section>

          <section className="grid gap-3" aria-label="Chiffres du jour">
            <div className="rounded-2xl bg-deep p-5 text-white">
              <p className="text-sm font-semibold text-brand-100">À traiter</p>
              <p className="mt-1 text-5xl leading-none font-extrabold tracking-tight" aria-live="polite">
                <AnimatedNumber value={aTraiter.length} />
              </p>
              <p className="mt-2 text-sm text-white/80">
                {aTraiter.length === 0
                  ? 'Vous êtes à jour.'
                  : aTraiter.length === 1
                    ? 'patient attend votre réponse'
                    : 'patients attendent votre réponse'}
              </p>
            </div>
            <div className="card grid grid-cols-2 divide-x divide-line">
              <div className="p-4">
                <p className="text-2xl font-extrabold text-ink"><AnimatedNumber value={demandes.length} /></p>
                <p className="text-sm text-muted">demandes ouvertes</p>
              </div>
              <div className="p-4">
                <p className="text-2xl font-extrabold text-ink"><AnimatedNumber value={reponsesDuJour} /></p>
                <p className="text-sm text-muted">réponses aujourd’hui</p>
              </div>
            </div>
          </section>
        </aside>

        {/* Colonne droite : file des demandes */}
        <section className="mt-8 lg:mt-0" aria-label="Demandes des patients">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Segmented<Onglet>
              label="Filtrer les demandes"
              value={onglet}
              onChange={setOnglet}
              taille="sm"
              options={[
                {
                  value: 'a-traiter',
                  label: (
                    <>
                      À traiter
                      <span className={`min-w-6 rounded-full px-1.5 py-0.5 text-xs ${onglet === 'a-traiter' ? 'bg-brand-50 text-brand-ink' : 'bg-surface/60'}`}>
                        <AnimatedNumber value={aTraiter.length} />
                      </span>
                    </>
                  ),
                },
                {
                  value: 'repondues',
                  label: (
                    <>
                      Répondues
                      <span className={`min-w-6 rounded-full px-1.5 py-0.5 text-xs ${onglet === 'repondues' ? 'bg-brand-50 text-brand-ink' : 'bg-surface/60'}`}>
                        <AnimatedNumber value={dejaRepondues.length} />
                      </span>
                    </>
                  ),
                },
              ]}
            />
            <Segmented<Vue>
              label="Affichage"
              role="group"
              value={vue}
              onChange={setVue}
              taille="sm"
              options={[
                { value: 'liste', label: <><ListIcon className="size-4" />Liste</> },
                { value: 'carte', label: <><MapIcon className="size-4" />Carte</> },
              ]}
            />
          </div>

          {vue === 'carte' && (
            <Carte
              className="card-enter mt-4"
              reperes={reperes}
              actif={actif}
              onSelect={(rid) => {
                if (rid === 'moi') return
                setActif(rid)
                setVue('liste')
                setTimeout(
                  () => document.getElementById(`demande-${rid}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
                  50,
                )
              }}
              label="Carte des demandes ouvertes autour de votre pharmacie"
            />
          )}

          {chargement ? (
            <div className="mt-4 grid gap-3" aria-hidden="true">
              {[0, 1].map((i) => (
                <div key={i} className="h-48 animate-pulse rounded-2xl bg-surface" />
              ))}
            </div>
          ) : visibles.length === 0 ? (
            <div className="mt-4 flex flex-col items-center gap-2 rounded-2xl border border-dashed border-line p-10 text-center text-muted">
              <InboxIcon className="size-8" />
              <p className="font-semibold text-ink">
                {onglet === 'a-traiter' ? 'Aucune demande en attente' : 'Aucune réponse pour l’instant'}
              </p>
              <p className="text-sm">
                {onglet === 'a-traiter'
                  ? 'Les nouvelles demandes s’affichent ici automatiquement.'
                  : 'Les demandes auxquelles vous répondez se rangent ici.'}
              </p>
            </div>
          ) : (
            <ul className="mt-4 grid gap-3 xl:grid-cols-2">
              {visibles.map((d) => (
                <CarteDemande
                  key={d.id}
                  demande={d}
                  now={now}
                  nouvelle={nouveaux.has(d.id)}
                  active={actif === d.id}
                  distance={distanceDe(d)}
                  pharmacieId={pharmacieId}
                  reponse={repondues.get(d.id)}
                  onRepondu={(r) => marquer(d.id, r)}
                  onResync={chargerRepondues}
                />
              ))}
            </ul>
          )}
        </section>
      </div>
    </Layout>
  )
}

const PRIX_RAPIDES = [150, 300, 500, 1000]

function CarteDemande({
  demande,
  now,
  nouvelle,
  active,
  distance,
  pharmacieId,
  reponse,
  onRepondu,
  onResync,
}: {
  demande: Demande
  now: number
  nouvelle: boolean
  active: boolean
  distance: number | null
  pharmacieId: string
  reponse: Reponse | undefined
  onRepondu: (r: { disponible: boolean; prix: number | null }) => void
  onResync: () => void
}) {
  const [prix, setPrix] = useState('')
  const [envoi, setEnvoi] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)
  const [juste, setJuste] = useState(false)
  const repondu = reponse !== undefined

  async function repondre(disponible: boolean) {
    setErreur(null)
    const montant = Number.parseInt(prix, 10)
    if (disponible && !(montant > 0)) {
      setErreur('Indiquez un prix en MRU pour signaler le médicament disponible.')
      return
    }
    setEnvoi(true)
    const valeur = { disponible, prix: disponible ? montant : null }
    const { error } = await supabase.from('reponses').insert({ demande_id: demande.id, pharmacie_id: pharmacieId, ...valeur })
    setEnvoi(false)
    if (!error) {
      setJuste(true)
      onRepondu(valeur)
      return
    }
    if (error.code === '23505') {
      onResync() // déjà répondu (contrainte unique) : on se resynchronise
      return
    }
    setErreur(
      error.code === '42501' ? 'Cette demande vient d’être clôturée par le patient.' : "La réponse n'a pas pu être envoyée. Réessayez.",
    )
  }

  function soumettre(e: FormEvent) {
    e.preventDefault()
    repondre(true)
  }

  return (
    <li
      id={`demande-${demande.id}`}
      className={`card-enter card lift flex flex-col p-5 ${nouvelle && !repondu ? 'card-new' : ''} ${active ? 'ring-2 ring-brand' : ''}`}
    >
      <div className="flex items-start justify-between gap-3">
        <Medicament3D nom={demande.medicament} className="size-14 shrink-0" />
        <p className="min-w-0 flex-1 self-center text-2xl leading-tight font-extrabold tracking-tight break-words text-ink">{demande.medicament}</p>
        {nouvelle && !repondu && <span className="badge shrink-0 bg-brand-dark text-xs text-white">Nouveau</span>}
      </div>
      <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
        {demande.quartier && (
          <span className="flex items-center gap-1.5">
            <PinIcon className="size-4" /> {demande.quartier}
            {distance !== null && <span className="font-semibold text-ink">· {formatDistance(distance)}</span>}
          </span>
        )}
        <span className="flex items-center gap-1.5">
          <ClockIcon className="size-4" /> {ilYa(demande.created_at, now)}
        </span>
        {demande.patient_nom && (
          <span className="flex items-center gap-1.5">
            <UserIcon className="size-4" /> {demande.patient_nom}
          </span>
        )}
      </p>

      {repondu ? (
        <div className="card-enter mt-4 flex items-center justify-between gap-3 rounded-xl bg-brand-50 px-4 py-3">
          <span className="flex items-center gap-2 font-bold text-brand-ink">
            <span className="grid size-7 place-items-center rounded-full bg-brand-dark text-white">
              <SuccessCheck animer={juste} />
            </span>
            Répondu
          </span>
          <span className="text-sm font-semibold text-muted">
            {reponse.disponible ? `Disponible${reponse.prix ? ` · ${formatPrix(reponse.prix)}` : ''}` : 'Pas en stock'}
          </span>
        </div>
      ) : (
        <form onSubmit={soumettre} className="mt-4 grid gap-3" noValidate>
          <div>
            <label htmlFor={`prix-${demande.id}`} className="sr-only">
              Prix en MRU pour {demande.medicament}
            </label>
            <div className="relative">
              <input
                id={`prix-${demande.id}`}
                type="number"
                inputMode="numeric"
                min={1}
                step={1}
                value={prix}
                onChange={(e) => setPrix(e.target.value)}
                placeholder="Prix"
                disabled={envoi}
                aria-invalid={!!erreur || undefined}
                className="field mt-0 pr-16 font-semibold"
              />
              <span className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 font-bold text-muted">MRU</span>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Prix rapides">
              {PRIX_RAPIDES.map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setPrix(String(v))}
                  aria-pressed={prix === String(v)}
                  className="chip min-h-9 px-3 text-sm"
                >
                  {new Intl.NumberFormat('fr-FR').format(v)}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button type="submit" disabled={envoi} className="btn btn-primary px-3 whitespace-nowrap">
              <CheckIcon className="size-5" />
              Disponible
            </button>
            <button type="button" disabled={envoi} onClick={() => repondre(false)} className="btn btn-secondary px-3 whitespace-nowrap">
              Pas en stock
            </button>
          </div>
          {erreur && (
            <p role="alert" className="alert-error text-sm">
              {erreur}
            </p>
          )}
        </form>
      )}
    </li>
  )
}
