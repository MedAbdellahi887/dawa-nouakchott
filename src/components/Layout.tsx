import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { espaceDe, useAuth } from '../lib/auth'
import { initiales } from '../lib/format'
import { supabase, type Role } from '../lib/supabase'
import { LangueToggle, ThemeToggle } from './effets'
import { LogOutIcon } from './icons'
import { MOT, MOT_VIEWBOX, SYMBOLE, SYMBOLE_VIEWBOX } from './marque'
import { tr } from '../lib/langue'

/** Logo Dawa : le D dont le creux est la croix de pharmacie, puis le mot en tracés. */
export function Logo({ size = 'md', inverse = false }: { size?: 'md' | 'lg'; inverse?: boolean }) {
  const lg = size === 'lg'
  return (
    <span className={`inline-flex items-center ${lg ? 'gap-2.5' : 'gap-2'} ${inverse ? 'text-white' : 'text-ink'}`}>
      <svg viewBox={SYMBOLE_VIEWBOX} className={`logo-symbole shrink-0 ${inverse ? 'logo-symbole--inverse' : ''} ${lg ? 'size-11' : 'size-9'}`} aria-hidden="true">
        <path fillRule="evenodd" d={SYMBOLE} />
      </svg>
      <svg viewBox={MOT_VIEWBOX} className={`w-auto shrink-0 fill-current ${lg ? 'h-6' : 'h-5'}`} aria-hidden="true">
        <path d={MOT} />
      </svg>
      <span className="sr-only">Dawa</span>
    </span>
  )
}

export function MenuCompte() {
  const { profil, deconnexion } = useAuth()
  const navigate = useNavigate()
  const [ouvert, setOuvert] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!ouvert) return
    const fermer = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !ref.current?.contains(e.target as Node)) setOuvert(false)
    }
    document.addEventListener('mousedown', fermer)
    document.addEventListener('keydown', fermer)
    return () => {
      document.removeEventListener('mousedown', fermer)
      document.removeEventListener('keydown', fermer)
    }
  }, [ouvert])

  if (!profil) {
    return (
      <Link to="/connexion" className="btn btn-secondary min-h-11 px-4 text-sm">
        {tr('Se connecter', 'تسجيل الدخول')}
      </Link>
    )
  }

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOuvert((o) => !o)}
        aria-expanded={ouvert}
        aria-haspopup="menu"
        aria-label={tr(`Mon compte : ${profil.nom || 'menu'}`, `حسابي: ${profil.nom || 'القائمة'}`)}
        className="flex min-h-11 items-center gap-2 rounded-full py-1 pe-3 ps-1 transition-colors hover:bg-surface-2 focus-visible:outline-3 focus-visible:outline-brand"
      >
        <span className="grid size-9 place-items-center rounded-full bg-brand-50 text-sm font-extrabold text-brand-ink">
          {initiales(profil.nom || '?')}
        </span>
        <span className="hidden max-w-32 truncate text-sm font-semibold text-ink sm:block">{profil.nom}</span>
      </button>
      {ouvert && (
        <div
          role="menu"
          className="card-enter absolute top-full end-0 z-20 mt-2 w-60 rounded-2xl border border-line bg-surface p-2 shadow-[var(--shadow-pop)]"
        >
          <div className="px-3 py-2">
            <p className="truncate font-bold text-ink">{profil.nom || tr('Mon compte', 'حسابي')}</p>
            <p className="text-sm text-muted">{profil.role === 'pharmacie' ? tr('Compte pharmacie', 'حساب صيدلية') : tr('Compte patient', 'حساب مريض')}</p>
          </div>
          <div className="my-1 h-px bg-line" />
          <button
            role="menuitem"
            type="button"
            onClick={async () => {
              setOuvert(false)
              await deconnexion()
              navigate('/', { replace: true })
            }}
            className="btn btn-danger-ghost min-h-11 w-full justify-start px-3"
          >
            <LogOutIcon className="size-5" />
            {tr('Se déconnecter', 'تسجيل الخروج')}
          </button>
        </div>
      )}
    </div>
  )
}

export function Layout({
  children,
  titre,
  large = false,
}: {
  children: ReactNode
  titre?: string
  large?: boolean
}) {
  const largeur = large ? 'max-w-5xl' : 'max-w-xl'
  const { profil } = useAuth()
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-[1100] border-b border-line/70 bg-surface/85 backdrop-blur-md">
        <div className={`mx-auto flex h-16 items-center gap-3 px-4 ${largeur}`}>
          <Link
            to={profil ? espaceDe(profil) : '/'}
            className="rounded-lg focus-visible:outline-3 focus-visible:outline-brand"
            aria-label={profil ? tr('Dawa, mon espace', 'دواء، مساحتي') : tr('Dawa, accueil', 'دواء، الرئيسية')}
          >
            <Logo />
          </Link>
          {titre && (
            <span className="ms-1 hidden truncate border-s border-line ps-3 text-sm font-semibold text-muted xs:block">
              {titre}
            </span>
          )}
          <div className="ms-auto flex items-center gap-1">
            <LangueToggle />
            <ThemeToggle />
            <MenuCompte />
          </div>
        </div>
      </header>
      <main className={`mx-auto px-4 pt-6 pb-16 ${largeur}`}>{children}</main>
    </div>
  )
}

export function LiveBadge() {
  return (
    <span className="inline-flex shrink-0 items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-xs font-bold whitespace-nowrap text-brand-ink">
      <span className="live-dot size-2 rounded-full bg-brand text-brand" />
      {tr('En direct', 'مباشر')}
    </span>
  )
}

export function Chargement() {
  return (
    <div className="grid min-h-dvh place-items-center" role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-3 text-muted">
        <span className="radar relative size-12" aria-hidden="true">
          <span />
          <span />
          <span />
          <i className="absolute inset-4 rounded-full bg-brand" />
        </span>
        {tr('Chargement…', 'جارٍ التحميل…')}
      </div>
    </div>
  )
}

/** Protège une route : connecté, et avec le bon rôle. */
function ConnexionAnonyme() {
  const location = useLocation()
  const [echec, setEchec] = useState(false)
  useEffect(() => {
    supabase.auth.signInAnonymously({ options: { data: { role: 'patient' } } }).then(({ error }) => {
      if (error) setEchec(true)
    })
  }, [])
  if (echec) return <Navigate to={`/connexion?suite=${encodeURIComponent(location.pathname + location.search)}`} replace />
  return <Chargement />
}

export function Protege({ role, children }: { role: Role; children: ReactNode }) {
  const { session, profil, pret, sortie } = useAuth()
  const location = useLocation()
  if (!pret) return <Chargement />
  if (sortie) return <Navigate to="/" replace />
  // Le patient n'a pas besoin de compte : session anonyme
  if (!session && role === 'patient') return <ConnexionAnonyme />
  if (!session || !profil) {
    return <Navigate to={`/connexion?suite=${encodeURIComponent(location.pathname + location.search)}`} replace />
  }
  if (profil.role !== role) return <Navigate to={espaceDe(profil)} replace />
  return <>{children}</>
}
