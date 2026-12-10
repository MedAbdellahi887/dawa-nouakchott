import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeftIcon, CrossIcon } from './icons'

export function Logo({ size = 'md' }: { size?: 'md' | 'lg' }) {
  const lg = size === 'lg'
  return (
    <span className="inline-flex items-center gap-2">
      <span
        className={`grid place-items-center rounded-xl bg-brand text-white shadow-card ${lg ? 'size-12' : 'size-9'}`}
      >
        <CrossIcon className={lg ? 'size-7' : 'size-5'} />
      </span>
      <span className={`font-extrabold tracking-tight text-ink ${lg ? 'text-4xl' : 'text-xl'}`}>Dawa</span>
    </span>
  )
}

export function Layout({
  children,
  titre,
  retour = true,
  action,
}: {
  children: ReactNode
  titre?: string
  retour?: boolean
  action?: ReactNode
}) {
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-10 border-b border-line bg-white/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-xl items-center gap-3 px-4">
          {retour && (
            <Link
              to="/"
              aria-label="Retour à l'accueil"
              className="-ml-2 grid size-11 place-items-center rounded-full text-muted transition-colors hover:bg-canvas hover:text-ink focus-visible:outline-2 focus-visible:outline-brand"
            >
              <ArrowLeftIcon className="size-5" />
            </Link>
          )}
          <Link to="/" className="rounded-lg focus-visible:outline-2 focus-visible:outline-brand">
            <Logo />
          </Link>
          {titre && (
            <span className="ml-1 truncate border-l border-line pl-3 text-sm font-semibold text-muted">{titre}</span>
          )}
          {action && <div className="ml-auto">{action}</div>}
        </div>
      </header>
      <main className="mx-auto max-w-xl px-4 pt-6 pb-16">{children}</main>
    </div>
  )
}

export function LiveBadge() {
  return (
    <span className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-darker">
      <span className="live-dot size-2 rounded-full bg-brand text-brand" />
      En direct
    </span>
  )
}
