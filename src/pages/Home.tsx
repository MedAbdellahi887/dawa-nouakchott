import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import type { Repere } from '../components/Carte'
import { Carte } from '../components/CarteLazy'
import { CounterRolls, Segmented, ThemeToggle } from '../components/effets'
import { MenuCompte, Logo } from '../components/Layout'
import { EcranPatient, EcranPharmacie } from '../components/Vitrine'
import { ArrowRightIcon, CheckCircleIcon, InboxIcon, MapIcon, PhoneIcon, SearchIcon, StoreIcon } from '../components/icons'
import { espaceDe, useAuth } from '../lib/auth'
import { centreQuartier, point, QUARTIERS } from '../lib/format'
import { PHARMACIE_COLS, supabase, type Pharmacie } from '../lib/supabase'

type Espace = 'patient' | 'pharmacie'

const ETAPES: Record<Espace, { titre: string; texte: string; Icone: typeof SearchIcon }[]> = {
  patient: [
    { titre: 'Écrivez le nom du médicament', texte: 'Avec votre quartier, ou votre position exacte si vous l’autorisez.', Icone: SearchIcon },
    { titre: 'Lisez les réponses en direct', texte: 'En stock ou non, le prix et la distance, triés pour vous.', Icone: MapIcon },
    { titre: 'Appelez ou partez', texte: 'Un bouton pour appeler la pharmacie, un autre pour l’itinéraire.', Icone: PhoneIcon },
  ],
  pharmacie: [
    { titre: 'Recevez les demandes du quartier', texte: 'Elles arrivent sur votre écran, avec une notification.', Icone: InboxIcon },
    { titre: 'Répondez en deux touches', texte: 'Un prix rapide, puis Disponible ou Pas en stock.', Icone: CheckCircleIcon },
    { titre: 'Le patient vous appelle', texte: 'Ou il arrive au comptoir avec l’itinéraire.', Icone: StoreIcon },
  ],
}

export default function Home() {
  const { profil, pret } = useAuth()
  const [pharmacies, setPharmacies] = useState<Pharmacie[]>([])
  const [espace, setEspace] = useState<Espace>('patient')

  useEffect(() => {
    supabase
      .from('pharmacies')
      .select(PHARMACIE_COLS)
      .then(({ data }) => setPharmacies((data as Pharmacie[] | null) ?? []))
  }, [])

  const reperes: Repere[] = useMemo(
    () =>
      pharmacies.flatMap((p) => {
        const pt = point(p.latitude, p.longitude) ?? centreQuartier(p.quartier)
        return pt
          ? [{ id: p.id, ...pt, type: p.ouverte ? ('pharmacie' as const) : ('fermee' as const), titre: `${p.nom}, ${p.quartier}` }]
          : []
      }),
    [pharmacies],
  )
  const ouvertes = pharmacies.filter((p) => p.ouverte).length

  // Connecté : l'accueil public n'a plus d'intérêt, on va directement à son espace
  if (pret && profil) return <Navigate to={espaceDe(profil)} replace />

  const lienPatient = '/connexion?mode=inscription&role=patient'
  const lienPharmacie = '/connexion?mode=inscription&role=pharmacie'

  return (
    <div className="min-h-dvh bg-surface">
      <header className="nav">
        <div className="wrap flex h-16 items-center justify-between">
          <Logo />
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <MenuCompte />
          </div>
        </div>
      </header>

      <main>
      {/* 1. Héros : la promesse et l'écran du produit, un écran exactement */}
      <section aria-labelledby="hero-h" className="hero ecran-hero aura flex items-center">
        <div className="wrap grid gap-6 pt-8 pb-12 lg:grid-cols-2 lg:items-center lg:py-6">
          <div className="min-w-0">
            <p className="hero-item inline-flex max-w-full items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-sm font-bold text-brand-ink" style={{ ['--i' as string]: 0 }}>
              <span className="live-dot size-2 rounded-full bg-brand text-brand" />
              {ouvertes > 0 ? `${ouvertes} pharmacies ouvertes en ce moment` : 'Pharmacies de Nouakchott'}
            </p>
            <div className="hero-mask mt-5">
              <h1 id="hero-h" className="hero-h1 text-[2.75rem] leading-[1.02] xs:text-5xl font-extrabold text-balance text-ink sm:text-6xl">
                Votre médicament, dans une pharmacie de <span className="text-brand">Nouakchott</span>.
              </h1>
            </div>
            <p className="hero-item mt-5 max-w-md text-lg text-pretty text-muted" style={{ ['--i' as string]: 1 }}>
              Une demande, et les pharmacies ouvertes répondent en direct : en stock ou non, le prix, la distance. Gratuit.
            </p>

            <div className="hero-item mt-8 grid gap-3 sm:max-w-md" style={{ ['--i' as string]: 2 }}>
              <Link to={lienPatient} className="btn btn-primary btn-lg min-h-16 justify-between px-6 text-lg sm:text-xl">
                <span className="flex items-center gap-3">
                  <SearchIcon className="size-6" />
                  Chercher un médicament
                </span>
                <ArrowRightIcon className="m-arrow size-6" />
              </Link>
              <Link to={lienPharmacie} className="btn btn-secondary btn-lg min-h-16 justify-between px-6">
                <span className="flex items-center gap-3">
                  <StoreIcon className="size-6 text-brand-ink" />
                  Inscrire ma pharmacie
                </span>
                <ArrowRightIcon className="m-arrow size-5 text-muted" />
              </Link>
              <p className="text-sm text-muted">
                Déjà inscrit ?{' '}
                <Link to="/connexion" className="link font-bold text-brand-ink">
                  Se connecter
                </Link>
              </p>
            </div>
          </div>

          <div className="hero-visual hidden min-w-0 lg:block">
            <EcranPatient />
          </div>
        </div>
      </section>

      {/* 2. La carte en direct, avec le moment counter-rolls */}
      <section aria-labelledby="carte-h" className="ecran border-y border-line/60 bg-canvas">
        <div className="wrap grid gap-10 py-16 lg:py-20">
          <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
            <h2 id="carte-h" className="text-4xl leading-tight font-extrabold text-balance text-ink sm:text-5xl">
              Les pharmacies partenaires, sur la carte.
            </h2>
            <dl className="grid grid-cols-3 gap-4">
              {[
                { valeur: String(ouvertes || pharmacies.length || 0), legende: 'ouvertes maintenant' },
                { valeur: String(QUARTIERS.length), legende: 'quartiers couverts' },
                { valeur: '0 MRU', legende: 'pour le patient' },
              ].map(({ valeur, legende }) => (
                <div key={legende}>
                  <dt className="sr-only">{legende}</dt>
                  <dd className="font-display text-3xl font-extrabold text-ink xs:text-4xl sm:text-5xl">
                    {/* la clé relance le compteur quand le vrai chiffre arrive de la base */}
                    <CounterRolls key={valeur} value={valeur} />
                  </dd>
                  <dd className="mt-1 text-sm text-muted">{legende}</dd>
                </div>
              ))}
            </dl>
          </div>
          <Carte reperes={reperes} zoomMax={13} className="map--hero rounded-3xl border border-line/80 shadow-card" label="Carte des pharmacies partenaires à Nouakchott" />
        </div>
      </section>

      {/* 3. Deux espaces : onglets, un clic change l'écran */}
      <section aria-labelledby="espaces-h">
        <div className="wrap grid gap-10 py-16 lg:py-20">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <h2 id="espaces-h" className="max-w-xl text-4xl leading-tight font-extrabold text-balance text-ink sm:text-5xl">
              Un espace pour le patient, un pour la pharmacie.
            </h2>
            <Segmented<Espace>
              label="Choisir l’espace"
              value={espace}
              onChange={setEspace}
              options={[
                { value: 'patient', label: 'Patient' },
                { value: 'pharmacie', label: 'Pharmacie' },
              ]}
            />
          </div>
          <div role="tabpanel" aria-label={espace === 'patient' ? 'Espace patient' : 'Espace pharmacie'} className="grid gap-6 lg:grid-cols-2 lg:items-center">
            <ol key={espace} className="grid gap-6">
              {ETAPES[espace].map(({ titre, texte, Icone }, i) => (
                <li key={titre} className="app-row flex gap-5" style={{ animationDelay: `calc(${i} * var(--m-stagger))` }}>
                  <span className="relative grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-ink">
                    <Icone className="size-6" />
                    <span className="absolute -top-2 -right-2 grid size-6 place-items-center rounded-full bg-brand-dark text-xs font-extrabold text-white">
                      {i + 1}
                    </span>
                  </span>
                  <div>
                    <h3 className="text-xl font-bold text-ink">{titre}</h3>
                    <p className="mt-1 max-w-prose text-muted">{texte}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div key={`ecran-${espace}`} className="app-row">
              {espace === 'patient' ? <EcranPatientFixe /> : <EcranPharmacie />}
            </div>
          </div>
        </div>
      </section>

      {/* 4. Clôture : la phrase, puis l'action */}
      <section aria-labelledby="fin-h" className="bg-deep text-white">
        <div className="wrap grid justify-items-start gap-8 py-20 lg:py-28">
          <div>
            <p className="text-sm font-bold tracking-widest text-brand-100 uppercase">Pharmaciens</p>
            <h2 id="fin-h" className="mt-3 max-w-3xl text-4xl leading-tight font-extrabold text-balance sm:text-6xl">
              Les patients du quartier vous cherchent déjà.
            </h2>
            <p className="mt-4 max-w-xl text-lg text-white/80">Inscription gratuite, sans engagement. Vos réponses partent en deux touches.</p>
          </div>
          <Link to={lienPharmacie} className="btn btn-lg btn-on-deep px-6">
            Inscrire ma pharmacie
            <ArrowRightIcon className="m-arrow size-5" />
          </Link>
        </div>
      </section>
      </main>

      <footer className="closing border-t border-line">
        <div className="wrap grid gap-1 py-8 text-sm text-muted">
          <p>
            <span className="font-bold text-ink">Dawa</span> (دواء) veut dire « médicament ».
          </p>
          <p>Démo réalisée pour un hackathon. Pharmacies et positions fictives. Carte : OpenStreetMap.</p>
        </div>
      </footer>
    </div>
  )
}

/** L'écran patient sans boucle : une seule boucle par page, celle du héros. */
function EcranPatientFixe() {
  return (
    <div className="mx-auto w-full max-w-md rounded-3xl border border-line bg-surface p-5 shadow-card">
      <p className="text-sm text-muted">Meilleure option</p>
      <p className="font-display text-2xl font-extrabold text-ink">Pharmacie Al Amal</p>
      <p className="text-sm text-muted">Tevragh Zeina · à 1,2 km</p>
      <div className="mt-4 flex items-baseline gap-2">
        <span className="font-display text-4xl font-extrabold text-ink">350</span>
        <span className="font-bold text-muted">MRU</span>
        <span className="badge badge-dispo ml-auto">
          <CheckCircleIcon className="size-4" /> En stock
        </span>
      </div>
      <div className="mt-4 grid grid-cols-[1fr_auto] gap-2">
        <span className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-2xl bg-brand-dark font-bold text-white">
          <PhoneIcon className="size-4" /> Appeler
        </span>
        <span className="inline-flex min-h-11 items-center justify-center rounded-2xl border border-line px-4 font-bold text-ink">Itinéraire</span>
      </div>
    </div>
  )
}
