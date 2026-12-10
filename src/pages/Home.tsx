import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import type { Repere } from '../components/Carte'
import { Carte } from '../components/CarteLazy'
import { Reveal, ThemeToggle } from '../components/effets'
import { MenuCompte, Logo } from '../components/Layout'
import { ArrowRightIcon, CheckCircleIcon, ClockIcon, MapIcon, PhoneIcon, PinIcon, SearchIcon, StoreIcon } from '../components/icons'
import { espaceDe, useAuth } from '../lib/auth'
import { centreQuartier, point, QUARTIERS } from '../lib/format'
import { PHARMACIE_COLS, supabase, type Pharmacie } from '../lib/supabase'

// Faits vérifiables, pas de chiffres inventés
const FAITS = [
  { Icone: CheckCircleIcon, titre: 'Gratuit', texte: 'pour les patients comme pour les pharmacies' },
  { Icone: ClockIcon, titre: 'En direct', texte: 'les réponses arrivent sans recharger la page' },
  { Icone: PinIcon, titre: `${QUARTIERS.length} quartiers`, texte: 'de Nouakchott couverts sur la carte' },
]

const ETAPES = [
  {
    titre: 'Vous décrivez ce qu’il vous faut',
    texte: 'Le nom du médicament et votre quartier. Votre position précise si vous le souhaitez.',
    Icone: SearchIcon,
  },
  {
    titre: 'Les pharmacies répondent en direct',
    texte: 'Disponible ou non, et à quel prix. Les réponses s’affichent sur la carte au fur et à mesure.',
    Icone: MapIcon,
  },
  {
    titre: 'Vous appelez ou vous y allez',
    texte: 'Un bouton pour appeler, un autre pour l’itinéraire. Fini le tour des pharmacies.',
    Icone: PhoneIcon,
  },
]

export default function Home() {
  const { profil, pret } = useAuth()
  const [pharmacies, setPharmacies] = useState<Pharmacie[]>([])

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

  const lienPatient = profil ? espaceDe(profil) : '/connexion?mode=inscription&role=patient'
  const lienPharmacie = profil ? espaceDe(profil) : '/connexion?mode=inscription&role=pharmacie'

  // Connecté : l'accueil public n'a plus d'intérêt, on va directement à son espace
  if (pret && profil) return <Navigate to={espaceDe(profil)} replace />

  return (
    <div className="min-h-dvh bg-surface">
      <div className="aura">
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
        <Logo />
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <MenuCompte />
        </div>
      </header>

      {/* Héros : promesse à gauche, ville vivante à droite */}
      <section className="mx-auto grid max-w-6xl gap-10 px-5 pt-8 pb-16 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:items-center lg:pt-14">
        <div className="t-stagger">
          <p style={{ ['--i' as string]: 0 }} className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-sm font-bold text-brand-ink">
            <span className="live-dot size-2 rounded-full bg-brand text-brand" />
            {ouvertes > 0 ? `${ouvertes} pharmacies ouvertes à Nouakchott` : 'Pharmacies de Nouakchott'}
          </p>
          <h1 style={{ ['--i' as string]: 1 }} className="mt-5 text-5xl leading-[1.02] font-extrabold tracking-tight text-balance text-ink sm:text-6xl">
            Votre médicament, trouvé en <span className="text-brand">30&nbsp;secondes</span>.
          </h1>
          <p style={{ ['--i' as string]: 2 }} className="mt-5 max-w-md text-lg text-pretty text-muted">
            Une seule demande, et les pharmacies autour de vous répondent en direct avec le prix et l’itinéraire.
          </p>

          <div style={{ ['--i' as string]: 3 }} className="mt-8 grid gap-3 sm:max-w-md">
            <Link to={lienPatient} className="group btn btn-primary btn-lg shine min-h-16 justify-between px-6 text-xl">
              <span className="flex items-center gap-3">
                <SearchIcon className="size-6" />
                Je cherche un médicament
              </span>
              <ArrowRightIcon className="size-6 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link to={lienPharmacie} className="group btn btn-secondary btn-lg lift min-h-16 justify-between px-6">
              <span className="flex items-center gap-3">
                <StoreIcon className="size-6 text-brand-ink" />
                Je suis une pharmacie
              </span>
              <ArrowRightIcon className="size-5 text-muted transition-transform group-hover:translate-x-1" />
            </Link>
            {!profil && (
              <p className="text-sm text-muted">
                Déjà inscrit ?{' '}
                <Link to="/connexion" className="font-bold text-brand-ink underline-offset-4 hover:underline">
                  Se connecter
                </Link>
              </p>
            )}
          </div>
        </div>

        <div className="card-enter relative" style={{ animationDelay: 'var(--duration-slow)' }}>
          <Carte reperes={reperes} zoomMax={13} className="map--hero shadow-[var(--shadow-pop)]" label="Carte des pharmacies partenaires à Nouakchott" />
          <div className="card absolute right-4 -bottom-6 left-4 flex items-center gap-3 p-4 sm:right-auto sm:max-w-xs">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-dark text-white">
              <CheckCircleIcon className="size-5" />
            </span>
            <p className="text-sm">
              <span className="block font-bold text-ink">Amoxicilline 500 mg</span>
              <span className="text-muted">Disponible à 350 MRU, à 1,2 km</span>
            </p>
          </div>
        </div>
      </section>

      {/* Bandeau de confiance */}
      <section aria-label="En bref" className="mx-auto max-w-6xl px-5 pb-12">
        <ul className="grid gap-3 sm:grid-cols-3">
          {FAITS.map(({ Icone, titre, texte }, i) => (
            <li key={titre}>
              <Reveal i={i} className="flex h-full items-center gap-4 rounded-3xl border border-line/80 bg-surface/80 p-4 backdrop-blur-sm">
                <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-ink">
                  <Icone className="size-5" />
                </span>
                <p className="leading-snug">
                  <span className="block font-display font-bold text-ink">{titre}</span>
                  <span className="text-sm text-muted">{texte}</span>
                </p>
              </Reveal>
            </li>
          ))}
        </ul>
      </section>
      </div>

      {/* Comment ça marche */}
      <section className="border-y border-line/60 bg-canvas">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:py-20">
          <Reveal>
            <h2 className="text-sm font-bold tracking-widest text-brand-ink uppercase">Comment ça marche</h2>
            <p className="mt-3 text-3xl leading-tight font-extrabold tracking-tight text-balance text-ink sm:text-4xl">
              Trois gestes, et c’est la pharmacie qui vient à vous.
            </p>
          </Reveal>
          <ol className="grid gap-8">
            {ETAPES.map(({ titre, texte, Icone }, i) => (
              <li key={titre}>
              <Reveal i={i + 1} className="flex gap-5">
                <span className="relative grid size-12 shrink-0 place-items-center rounded-2xl bg-surface text-brand-ink shadow-card">
                  <Icone className="size-6" />
                  <span className="absolute -top-2 -right-2 grid size-6 place-items-center rounded-full bg-brand-dark text-xs font-extrabold text-white">
                    {i + 1}
                  </span>
                </span>
                <div>
                  <h3 className="text-lg font-extrabold text-ink">{titre}</h3>
                  <p className="mt-1 max-w-prose text-muted">{texte}</p>
                </div>
              </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Pour les pharmacies */}
      <Reveal className="mx-auto max-w-6xl px-5 py-16">
        <section className="grid gap-6 overflow-hidden rounded-3xl bg-deep p-8 text-white sm:p-10 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
          <div>
            <p className="text-sm font-bold tracking-widest text-brand-100 uppercase">Pharmaciens</p>
            <p className="mt-3 max-w-xl text-3xl leading-tight font-extrabold tracking-tight text-balance">
              Recevez les demandes de votre quartier et répondez en deux touches.
            </p>
            <p className="mt-3 max-w-xl text-white/80">
              Inscription gratuite. Indiquez votre stock et votre prix, le patient vous appelle ou vient directement.
            </p>
          </div>
          <Link to={lienPharmacie} className="btn btn-lg btn-on-deep shine px-6">
            Inscrire ma pharmacie
            <ArrowRightIcon className="size-5" />
          </Link>
        </section>
      </Reveal>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-8 text-sm text-muted sm:flex-row sm:justify-between">
          <p>
            <span className="font-bold text-ink">Dawa</span> (دواء) veut dire « médicament ».
          </p>
          <p>Démo réalisée pour un hackathon. Pharmacies et positions fictives.</p>
        </div>
      </footer>
    </div>
  )
}
