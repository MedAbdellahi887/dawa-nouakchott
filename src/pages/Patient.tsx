import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import type { Repere } from '../components/Carte'
import { Carte } from '../components/CarteLazy'
import { AnimatedNumber, useToast, vibrer } from '../components/effets'
import { Layout, LiveBadge } from '../components/Layout'
import { Medicament3D } from '../components/Medicament3D'
import {
  ArrowLeftIcon,
  CheckCircleIcon,
  ChevronRightIcon,
  ClockIcon,
  InboxIcon,
  LocateIcon,
  NavigationIcon,
  PhoneIcon,
  PinIcon,
  SearchIcon,
} from '../components/icons'
import { useAuth } from '../lib/auth'
import { renduDe } from '../lib/medicaments'
import {
  centreQuartier,
  distanceKm,
  formatDistance,
  formatPrix,
  ilYa,
  itineraireHref,
  point,
  QUARTIERS,
  telHref,
  type Point,
} from '../lib/format'
import { PHARMACIE_COLS, supabase, type Demande, type Pharmacie, type ReponseDetail } from '../lib/supabase'

function useMaintenant(intervalle = 30_000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), intervalle)
    return () => clearInterval(t)
  }, [intervalle])
  return now
}

/* ============================================================
   /patient : nouvelle demande + historique
   ============================================================ */

type DemandeResume = Demande & { reponses: { disponible: boolean }[] }

export default function PatientAccueil() {
  const { profil } = useAuth()
  const [params] = useSearchParams()
  const ancienLien = params.get('demande')
  const prenom = (profil?.nom ?? '').split(' ')[0]

  // Compatibilité avec l'ancien lien /patient?demande=<id>
  if (ancienLien) return <Navigate to={`/patient/demande/${ancienLien}`} replace />

  return (
    <Layout titre="Patient">
      <h1 className="text-3xl leading-tight font-extrabold tracking-tight text-balance text-ink sm:text-4xl">
        {prenom ? `Bonjour ${prenom},` : 'Bonjour,'}
        <span className="block text-muted">quel médicament cherchez-vous ?</span>
      </h1>
      <NouvelleDemande />
      <MesDemandes />
    </Layout>
  )
}

function NouvelleDemande() {
  const { profil } = useAuth()
  const navigate = useNavigate()
  const [medicament, setMedicament] = useState('')
  const [quartier, setQuartier] = useState(QUARTIERS[0].nom)
  const [position, setPosition] = useState<Point | null>(null)
  const [geoEtat, setGeoEtat] = useState<'idle' | 'recherche' | 'ok' | 'refus'>('idle')
  const [envoi, setEnvoi] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)

  function localiser() {
    if (!('geolocation' in navigator)) {
      setGeoEtat('refus')
      return
    }
    setGeoEtat('recherche')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude })
        setGeoEtat('ok')
      },
      () => setGeoEtat('refus'),
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 },
    )
  }

  async function envoyer(e: FormEvent) {
    e.preventDefault()
    if (!medicament.trim()) {
      setErreur('Indiquez le nom du médicament.')
      return
    }
    setErreur(null)
    setEnvoi(true)
    const p = position ?? centreQuartier(quartier)
    const { data, error } = await supabase
      .from('demandes')
      .insert({
        medicament: medicament.trim(),
        quartier,
        patient_nom: profil?.nom || null,
        latitude: p?.lat ?? null,
        longitude: p?.lng ?? null,
      })
      .select('id')
      .single()
    setEnvoi(false)
    if (error || !data) {
      setErreur("La demande n'a pas pu être envoyée. Vérifiez votre connexion et réessayez.")
      return
    }
    navigate(`/patient/demande/${data.id}`)
  }

  return (
    <form onSubmit={envoyer} className="card mt-6 grid gap-5 p-5" noValidate>
      <div>
        <label htmlFor="medicament" className="field-label">
          Médicament
        </label>
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-4 mt-1 size-5 -translate-y-1/2 text-muted" />
          <input
            id="medicament"
            className="field pl-12"
            value={medicament}
            onChange={(e) => setMedicament(e.target.value)}
            placeholder="Ex. Amoxicilline 500 mg"
            autoComplete="off"
            enterKeyHint="send"
            required
            aria-invalid={(erreur !== null && !medicament.trim()) || undefined}
          />
        </div>
        {medicament.trim().length >= 3 && (
          <div className="mt-3 flex items-center gap-3 rounded-xl bg-surface-2 p-2 pr-4" aria-live="polite">
            <Medicament3D nom={medicament} className="size-14 shrink-0" />
            <p className="min-w-0 text-sm">
              <span className="block font-semibold text-ink">{renduDe(medicament).forme}</span>
              <span className="block text-muted">
                {renduDe(medicament).reconnu ? 'Forme reconnue' : 'Forme non reconnue : modèle par défaut'}
              </span>
            </p>
          </div>
        )}
      </div>

      <fieldset>
        <legend className="field-label">Où êtes-vous ?</legend>
        <button
          type="button"
          onClick={localiser}
          aria-pressed={geoEtat === 'ok'}
          className={`chip mt-2 w-full justify-center sm:w-auto ${geoEtat === 'ok' ? '' : 'border-dashed'}`}
          disabled={geoEtat === 'recherche'}
        >
          <LocateIcon className="size-5" />
          {geoEtat === 'recherche'
            ? 'Localisation…'
            : geoEtat === 'ok'
              ? 'Position précise utilisée'
              : 'Utiliser ma position'}
        </button>
        {geoEtat === 'refus' && (
          <p className="field-hint">Position indisponible : on utilisera le centre du quartier choisi.</p>
        )}
        <p className="mt-4 text-sm font-semibold text-muted">Quartier</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {QUARTIERS.map((q) => (
            <label key={q.nom} className="cursor-pointer">
              <input
                type="radio"
                name="quartier"
                value={q.nom}
                checked={quartier === q.nom}
                onChange={() => setQuartier(q.nom)}
                className="peer sr-only"
              />
              <span className="chip">{q.nom}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {erreur && (
        <p role="alert" className="alert-error">
          {erreur}
        </p>
      )}

      <button type="submit" disabled={envoi} className="btn btn-primary btn-lg">
        {envoi ? 'Envoi…' : 'Envoyer ma demande'}
      </button>
    </form>
  )
}

function MesDemandes() {
  const [demandes, setDemandes] = useState<DemandeResume[] | null>(null)
  const now = useMaintenant()

  const charger = useCallback(async () => {
    const { data } = await supabase
      .from('demandes')
      .select('*, reponses(disponible)')
      .order('created_at', { ascending: false })
      .limit(20)
    setDemandes((data as DemandeResume[] | null) ?? [])
  }, [])

  useEffect(() => {
    charger()
    // RLS : ne reçoit que les réponses à mes demandes
    const channel = supabase
      .channel('mes-reponses')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'reponses' }, () => charger())
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [charger])

  return (
    <section className="mt-10" aria-labelledby="titre-historique">
      <h2 id="titre-historique" className="text-lg font-extrabold text-ink">
        Mes demandes
      </h2>
      {demandes === null ? (
        <div className="mt-3 grid gap-3" aria-hidden="true">
          <div className="h-20 animate-pulse rounded-2xl bg-surface" />
        </div>
      ) : demandes.length === 0 ? (
        <div className="mt-3 flex items-center gap-3 rounded-2xl border border-dashed border-line p-5 text-muted">
          <InboxIcon className="size-6 shrink-0" />
          Vos demandes apparaîtront ici, avec les réponses des pharmacies.
        </div>
      ) : (
        <ul className="mt-3 grid gap-2">
          {demandes.map((d) => {
            const dispo = d.reponses.filter((r) => r.disponible).length
            const ouverte = d.statut === 'ouverte'
            return (
              <li key={d.id}>
                <Link
                  to={`/patient/demande/${d.id}`}
                  className="card lift flex items-center gap-4 p-4 hover:border-brand/50 focus-visible:outline-3 focus-visible:outline-brand"
                >
                  <span className="relative shrink-0">
                    <Medicament3D nom={d.medicament} className="size-14" />
                    <span
                      className={`absolute -right-1 -bottom-1 grid size-6 place-items-center rounded-full ring-2 ring-surface ${dispo ? 'bg-brand-50 text-brand-ink' : 'bg-surface-2 text-muted'}`}
                    >
                      {dispo ? <CheckCircleIcon className="size-4" /> : <ClockIcon className="size-4" />}
                    </span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold text-ink">{d.medicament}</span>
                    <span className="block text-sm text-muted">
                      {d.reponses.length === 0
                        ? 'Aucune réponse'
                        : `${d.reponses.length} réponse${d.reponses.length > 1 ? 's' : ''}, ${dispo} disponible${dispo > 1 ? 's' : ''}`}
                      {' · '}
                      {ilYa(d.created_at, now)}
                    </span>
                  </span>
                  {!ouverte && <span className="badge badge-rupture text-xs">Clôturée</span>}
                  <ChevronRightIcon className="size-5 shrink-0 text-muted" />
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

/* ============================================================
   /patient/demande/:id : réponses en direct + carte
   ============================================================ */

type ReponseEnrichie = ReponseDetail & { position: Point | null; distance: number | null }

function trier(reponses: ReponseEnrichie[]): ReponseEnrichie[] {
  return [...reponses].sort((a, b) => {
    if (a.disponible !== b.disponible) return a.disponible ? -1 : 1
    const prix = (a.prix ?? Infinity) - (b.prix ?? Infinity)
    if (prix !== 0 && Number.isFinite(prix)) return prix
    return (a.distance ?? Infinity) - (b.distance ?? Infinity)
  })
}

/** Position actuelle du patient, suivie en direct tant que la page est ouverte. */
function usePositionActuelle() {
  const [position, setPosition] = useState<Point | null>(null)
  const [etat, setEtat] = useState<'idle' | 'recherche' | 'ok' | 'refus'>('idle')
  const suivi = useRef<number | null>(null)

  const suivre = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setEtat('refus')
      return
    }
    if (suivi.current !== null) return
    setEtat('recherche')
    suivi.current = navigator.geolocation.watchPosition(
      (pos) => {
        setPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude })
        setEtat('ok')
      },
      (err) => {
        // Un délai dépassé n'arrête pas le suivi ; un refus, si
        if (err.code !== err.PERMISSION_DENIED) return
        setEtat('refus')
        if (suivi.current !== null) navigator.geolocation.clearWatch(suivi.current)
        suivi.current = null
      },
      { enableHighAccuracy: true, maximumAge: 30_000, timeout: 20_000 },
    )
  }, [])

  useEffect(() => {
    // Déjà autorisée : on suit sans redemander. Sinon, le patient appuie sur le bouton.
    navigator.permissions
      ?.query({ name: 'geolocation' })
      .then((s) => {
        if (s.state === 'granted') suivre()
      })
      .catch(() => {})
    return () => {
      if (suivi.current !== null) navigator.geolocation.clearWatch(suivi.current)
      suivi.current = null
    }
  }, [suivre])

  return { position, etat, suivre }
}

export function PatientDemande() {
  const { id = '' } = useParams()
  const [demande, setDemande] = useState<Demande | null>(null)
  const [introuvable, setIntrouvable] = useState(false)
  const [reponses, setReponses] = useState<ReponseDetail[]>([])
  const [positions, setPositions] = useState<Record<string, Point>>({})
  const [nouveaux, setNouveaux] = useState<Set<string>>(new Set())
  const [actif, setActif] = useState<string | null>(null)
  const [cloture, setCloture] = useState(false)
  const premier = useRef(true)
  const connus = useRef<Set<string>>(new Set())
  const now = useMaintenant()
  const { notifier } = useToast()
  const actuelle = usePositionActuelle()

  const chargerReponses = useCallback(async () => {
    const { data } = await supabase.from('reponses_detail').select('*').eq('demande_id', id)
    if (!data) return
    const liste = data as ReponseDetail[]
    const arrives = liste.filter((r) => !connus.current.has(r.id))
    if (!premier.current && arrives.length) {
      setNouveaux((n) => new Set([...n, ...arrives.map((r) => r.id)]))
      const r = arrives[0]
      notifier(
        r.disponible ? `${r.pharmacie_nom} l’a en stock` : `Réponse de ${r.pharmacie_nom}`,
        r.disponible ? (r.prix ? `Disponible à ${formatPrix(r.prix)}` : 'Disponible') : 'Pas en stock pour le moment',
      )
      vibrer()
    }
    connus.current = new Set(liste.map((r) => r.id))
    premier.current = false
    setReponses(liste)
    const ids = [...new Set(liste.map((r) => r.pharmacie_id))]
    if (ids.length) {
      const { data: ph } = await supabase.from('pharmacies').select(PHARMACIE_COLS).in('id', ids)
      const map: Record<string, Point> = {}
      for (const p of (ph as Pharmacie[] | null) ?? []) {
        const pt = point(p.latitude, p.longitude)
        if (pt) map[p.id] = pt
      }
      setPositions(map)
    }
  }, [id, notifier])

  useEffect(() => {
    premier.current = true
    connus.current = new Set()
    setReponses([])
    setNouveaux(new Set())
    supabase
      .from('demandes')
      .select('*')
      .eq('id', id)
      .maybeSingle()
      .then(({ data }) => {
        if (data) setDemande(data as Demande)
        else setIntrouvable(true)
      })
    chargerReponses()

    const channel = supabase
      .channel(`reponses-${id}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'reponses', filter: `demande_id=eq.${id}` },
        () => chargerReponses(),
      )
      .subscribe()
    // Filet de sécurité si le temps réel tarde (démarrage à froid, réseau mobile)
    const secours = setInterval(chargerReponses, 10_000)
    return () => {
      clearInterval(secours)
      supabase.removeChannel(channel)
    }
  }, [id, chargerReponses])

  // Lieu de la demande, remplacé par la position actuelle dès qu'elle est connue
  const lieuDemande = useMemo(
    () => (demande ? (point(demande.latitude, demande.longitude) ?? centreQuartier(demande.quartier)) : null),
    [demande],
  )
  const moi = actuelle.position ?? lieuDemande

  const enrichies: ReponseEnrichie[] = useMemo(
    () =>
      trier(
        reponses.map((r) => {
          const position = positions[r.pharmacie_id] ?? null
          return { ...r, position, distance: moi && position ? distanceKm(moi, position) : null }
        }),
      ),
    [reponses, positions, moi],
  )

  const reperes: Repere[] = useMemo(() => {
    const liste: Repere[] = []
    if (moi) {
      liste.push({ id: 'moi', ...moi, type: 'moi', titre: actuelle.position ? 'Votre position actuelle' : 'Lieu de votre demande' })
    }
    // Seules les pharmacies qui ont confirmé l'avoir en stock, avec leur prix
    for (const r of enrichies) {
      if (!r.position || !r.disponible) continue
      liste.push({
        id: r.id,
        ...r.position,
        type: 'dispo',
        label: r.prix ? formatPrix(r.prix) : 'En stock',
        titre: `${r.pharmacie_nom}, en stock${r.prix ? `, ${formatPrix(r.prix)}` : ''}`,
      })
    }
    return liste
  }, [enrichies, moi, actuelle.position])

  // Recadre quand une pharmacie confirme ou quand la position actuelle arrive, pas à chaque pas
  const cadrage = `${reperes
    .filter((r) => r.id !== 'moi')
    .map((r) => r.id)
    .join('|')}:${actuelle.position ? 'actuelle' : 'demande'}`

  function selectionner(rid: string) {
    if (rid === 'moi') return
    setActif(rid)
    document.getElementById(`reponse-${rid}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  async function cloturer() {
    setCloture(true)
    const { error } = await supabase.from('demandes').update({ statut: 'fermee' }).eq('id', id)
    setCloture(false)
    if (!error && demande) setDemande({ ...demande, statut: 'fermee' })
  }

  if (introuvable) {
    return (
      <Layout titre="Patient">
        <div className="card p-6 text-center">
          <p className="text-lg font-bold text-ink">Cette demande est introuvable.</p>
          <p className="mt-1 text-muted">Elle a peut-être été faite depuis un autre compte.</p>
          <Link to="/patient" className="btn btn-primary mt-5 w-full">
            Faire une nouvelle demande
          </Link>
        </div>
      </Layout>
    )
  }

  const ouverte = demande?.statut !== 'fermee'
  const dispo = enrichies.filter((r) => r.disponible)
  const meilleure = dispo[0]

  return (
    <Layout titre="Ma demande">
      <Link to="/patient" className="btn btn-ghost -ml-3 min-h-11 px-3 text-sm">
        <ArrowLeftIcon className="size-4" />
        Mes demandes
      </Link>

      <section className="card-enter card mt-2 p-5">
        <div className="flex items-start justify-between gap-3">
          {demande && <Medicament3D nom={demande.medicament} vivant className="size-24 shrink-0 sm:size-32" />}
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-muted">Vous cherchez</p>
            <h1 className="mt-1 text-3xl leading-tight font-extrabold tracking-tight break-words text-ink">
              {demande?.medicament ?? '…'}
            </h1>
          </div>
          {ouverte ? <LiveBadge /> : <span className="badge badge-rupture shrink-0 text-xs">Clôturée</span>}
        </div>
        {demande && (
          <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
            {demande.quartier && (
              <span className="flex items-center gap-1.5">
                <PinIcon className="size-4" /> {demande.quartier}
              </span>
            )}
            <span className="flex items-center gap-1.5">
              <ClockIcon className="size-4" /> Envoyée {ilYa(demande.created_at, now)}
            </span>
          </p>
        )}

        {ouverte && (
          <div className="mt-5 flex items-center gap-4 rounded-xl bg-brand-50 p-4" aria-live="polite">
            <div className="radar relative size-10 shrink-0" aria-hidden="true">
              <span />
              <span />
              <span />
              <i className="absolute inset-3 rounded-full bg-brand" />
            </div>
            <div>
              <p className="font-bold text-brand-ink">
                {reponses.length === 0
                  ? 'Demande envoyée'
                  : <><AnimatedNumber value={reponses.length} /> pharmacie{reponses.length > 1 ? 's ont' : ' a'} répondu</>}
              </p>
              <p className="text-sm">
                <span className="t-shimmer" data-text="Les pharmacies répondent…">
                  Les pharmacies répondent…
                </span>
              </p>
            </div>
          </div>
        )}
      </section>

      {meilleure && (
        <section
          className="card-enter mt-4 overflow-hidden rounded-2xl bg-deep p-5 text-white"
          aria-label="Meilleure option"
        >
          <p className="text-sm font-bold tracking-wide text-brand-100 uppercase">Meilleure option</p>
          <div className="mt-2 flex items-end justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xl leading-snug font-extrabold">{meilleure.pharmacie_nom}</p>
              <p className="text-white/80">
                {meilleure.pharmacie_quartier}
                {meilleure.distance !== null && ` · à ${formatDistance(meilleure.distance)}`}
              </p>
            </div>
            {meilleure.prix && (
              <p className="shrink-0 text-right text-3xl leading-none font-extrabold tracking-tight">
                {new Intl.NumberFormat('fr-FR').format(meilleure.prix)}
                <span className="ml-1 text-base font-bold text-white/80">MRU</span>
              </p>
            )}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {meilleure.pharmacie_telephone && (
              <a href={telHref(meilleure.pharmacie_telephone)} className="btn min-h-12 btn-on-deep">
                <PhoneIcon className="size-5" />
                Appeler
              </a>
            )}
            {meilleure.position && (
              <a
                href={itineraireHref(meilleure.position)}
                target="_blank"
                rel="noreferrer"
                className={`btn min-h-12 btn-outline-on-deep ${meilleure.pharmacie_telephone ? '' : 'col-span-2'}`}
              >
                <NavigationIcon className="size-5" />
                Itinéraire
              </a>
            )}
          </div>
        </section>
      )}

      <section className="mt-8" aria-labelledby="titre-reponses">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="titre-reponses" className="text-lg font-extrabold text-ink">
            Réponses
          </h2>
          <p className="text-sm text-muted" aria-live="polite">
            {reponses.length === 0 ? 'En attente' : `${dispo.length} sur ${reponses.length} disponible${dispo.length > 1 ? 's' : ''}`}
          </p>
        </div>

        {moi && (
          <div className="mt-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <p className="flex items-center gap-2 text-sm text-muted" aria-live="polite">
                <span className="relative flex size-3 shrink-0 rounded-full bg-me" aria-hidden="true" />
                {actuelle.position
                  ? 'Votre position actuelle, suivie en direct'
                  : actuelle.etat === 'refus'
                    ? 'Position refusée : lieu de votre demande'
                    : 'Lieu de votre demande'}
              </p>
              {!actuelle.position && actuelle.etat !== 'refus' && (
                <button
                  type="button"
                  className="btn btn-secondary min-h-11 px-4 text-sm"
                  onClick={actuelle.suivre}
                  disabled={actuelle.etat === 'recherche'}
                >
                  <LocateIcon className="size-4" />
                  {actuelle.etat === 'recherche' ? 'Localisation…' : 'Afficher ma position actuelle'}
                </button>
              )}
            </div>
            <Carte
              reperes={reperes}
              actif={actif}
              onSelect={selectionner}
              cadrage={cadrage}
              label="Carte des pharmacies qui ont confirmé avoir le médicament, avec leur prix et votre position"
            />
            {dispo.length === 0 && (
              <p className="mt-2 text-sm text-muted">
                Aucune pharmacie n’a encore confirmé. Celles qui l’ont en stock apparaîtront sur la carte avec leur prix.
              </p>
            )}
          </div>
        )}

        {reponses.length === 0 ? (
          <div className="mt-3 rounded-2xl border border-dashed border-line p-8 text-center text-muted">
            Les réponses s’afficheront ici et sur la carte, sans recharger la page.
          </div>
        ) : (
          <ul className="mt-3 grid gap-3">
            {enrichies.map((r) => (
              <li
                key={r.id}
                id={`reponse-${r.id}`}
                className={`card-enter card lift p-4 ${nouveaux.has(r.id) ? 'card-new' : ''} ${actif === r.id ? 'ring-2 ring-brand' : ''}`}
                onMouseEnter={() => setActif(r.id)}
              >
                <div>
                  <div className="min-w-0">
                    <p data-nom className={`text-lg leading-snug font-bold ${r.disponible ? 'text-ink' : 'text-muted'}`}>
                      {r.pharmacie_nom}
                    </p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-sm text-muted">
                      <span className="flex items-center gap-1">
                        <PinIcon className="size-4" /> {r.pharmacie_quartier}
                      </span>
                      {r.distance !== null && <span>à {formatDistance(r.distance)}</span>}
                    </p>
                  </div>
                  <div className="mt-3">
                    {r.disponible ? (
                      <span className="badge badge-dispo">
                        <CheckCircleIcon className="size-4" />
                        Disponible{r.prix ? ` · ${formatPrix(r.prix)}` : ''}
                      </span>
                    ) : (
                      <span className="badge badge-rupture">Pas en stock</span>
                    )}
                  </div>
                </div>
                {(r.pharmacie_telephone || r.position) && (
                  <div className="mt-4 flex gap-2">
                    {r.pharmacie_telephone && (
                      <a
                        href={telHref(r.pharmacie_telephone)}
                        className={`btn flex-1 ${r.disponible ? 'btn-primary' : 'btn-secondary'}`}
                      >
                        <PhoneIcon className="size-5" />
                        Appeler
                      </a>
                    )}
                    {r.position && (
                      <a
                        href={itineraireHref(r.position)}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-secondary"
                        aria-label={`Itinéraire vers ${r.pharmacie_nom}`}
                      >
                        <NavigationIcon className="size-5" />
                        <span className="hidden sm:inline">Itinéraire</span>
                      </a>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        <Link to="/patient" className="btn btn-secondary btn-lg">
          Nouvelle demande
        </Link>
        {ouverte && (
          <button type="button" onClick={cloturer} disabled={cloture} className="btn btn-ghost btn-lg">
            <CheckCircleIcon className="size-5" />
            {cloture ? 'Clôture…' : 'J’ai trouvé, clôturer'}
          </button>
        )}
      </div>
    </Layout>
  )
}
