import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { changerLangue, tr, useLangue } from '../lib/langue'
import { useTheme } from '../lib/theme'
import { CheckCircleIcon, MoonIcon, SunIcon, XIcon } from './icons'

/* ------------------------------------------------------------------
   Bascule clair / sombre (transitions.dev #09 icon swap)
   ------------------------------------------------------------------ */
export function ThemeToggle({ className = '' }: { className?: string }) {
  const { theme, basculer } = useTheme()
  const sombre = theme === 'dark'
  return (
    <button
      type="button"
      onClick={basculer}
      aria-label={sombre ? tr('Passer en mode clair', 'التبديل إلى الوضع الفاتح') : tr('Passer en mode sombre', 'التبديل إلى الوضع الداكن')}
      title={sombre ? tr('Mode clair', 'الوضع الفاتح') : tr('Mode sombre', 'الوضع الداكن')}
      className={`grid size-11 place-items-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-ink focus-visible:outline-3 focus-visible:outline-brand ${className}`}
    >
      <span className="t-icon-swap" data-state={sombre ? 'b' : 'a'}>
        <MoonIcon className="t-icon size-5" data-icon="a" />
        <SunIcon className="t-icon size-5" data-icon="b" />
      </span>
    </button>
  )
}

/** Bouton FR / عربي : montre la langue vers laquelle on passe. */
export function LangueToggle() {
  const ar = useLangue() === 'ar'
  return (
    <button
      type="button"
      onClick={() => changerLangue(ar ? 'fr' : 'ar')}
      lang={ar ? 'fr' : 'ar'}
      aria-label={ar ? 'Passer en français' : 'التبديل إلى العربية'}
      className="grid min-h-11 min-w-11 place-items-center rounded-full px-2 text-sm font-bold text-muted transition-colors hover:bg-surface-2 hover:text-ink focus-visible:outline-3 focus-visible:outline-brand"
    >
      {ar ? 'FR' : 'عربي'}
    </button>
  )
}

/* ------------------------------------------------------------------
   Contrôle segmenté à pastille glissante (transitions.dev #16)
   ------------------------------------------------------------------ */
export type Option<T extends string> = { value: T; label: ReactNode; ariaLabel?: string }

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  role = 'tablist',
  label,
  className = '',
  pleineLargeur = false,
  taille = 'md',
}: {
  options: Option<T>[]
  value: T
  onChange: (v: T) => void
  role?: 'tablist' | 'radiogroup' | 'group'
  label: string
  className?: string
  pleineLargeur?: boolean
  taille?: 'md' | 'sm'
}) {
  const conteneur = useRef<HTMLDivElement>(null)
  const pastille = useRef<HTMLSpanElement>(null)
  const premier = useRef(true)

  const placer = useCallback(() => {
    const c = conteneur.current
    const p = pastille.current
    if (!c || !p) return
    const actif = c.querySelector<HTMLElement>(`[data-value="${CSS.escape(value)}"]`)
    if (!actif) return
    if (premier.current) p.style.transition = 'none'
    p.style.width = `${actif.offsetWidth}px`
    p.style.height = `${actif.offsetHeight}px`
    p.style.top = `${actif.offsetTop}px`
    p.style.transform = `translateX(${actif.offsetLeft}px)`
    if (premier.current) {
      void p.offsetWidth // reflow avant de réactiver la transition
      p.style.transition = ''
      premier.current = false
    }
  }, [value])

  useLayoutEffect(placer, [placer])
  useEffect(() => {
    const ro = new ResizeObserver(placer)
    if (conteneur.current) ro.observe(conteneur.current)
    return () => ro.disconnect()
  }, [placer])

  const roleItem = role === 'tablist' ? 'tab' : role === 'radiogroup' ? 'radio' : undefined

  return (
    <div
      ref={conteneur}
      role={role}
      aria-label={label}
      className={`t-tabs gap-1 rounded-xl bg-line/60 p-1 ${pleineLargeur ? 'grid' : 'inline-flex'} ${className}`}
      style={pleineLargeur ? { gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` } : undefined}
      onKeyDown={(e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
        const i = options.findIndex((o) => o.value === value)
        const j = (i + (e.key === 'ArrowRight' ? 1 : -1) + options.length) % options.length
        onChange(options[j].value)
        conteneur.current?.querySelector<HTMLElement>(`[data-value="${CSS.escape(options[j].value)}"]`)?.focus()
        e.preventDefault()
      }}
    >
      <span ref={pastille} className="t-tabs-pill" aria-hidden="true" />
      {options.map((o) => {
        const actif = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            data-value={o.value}
            role={roleItem}
            aria-selected={role === 'tablist' ? actif : undefined}
            aria-checked={role === 'radiogroup' ? actif : undefined}
            aria-pressed={role === 'group' ? actif : undefined}
            aria-label={o.ariaLabel}
            tabIndex={roleItem && !actif ? -1 : 0}
            onClick={() => onChange(o.value)}
            className={`relative flex items-center justify-center gap-2 rounded-lg font-bold transition-colors focus-visible:outline-3 focus-visible:outline-brand ${
              taille === 'sm' ? 'min-h-11 px-3 text-sm' : 'min-h-11 px-4'
            } ${actif ? 'text-ink' : 'text-muted hover:text-ink'}`}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

/* ------------------------------------------------------------------
   Nombre qui change en douceur (transitions.dev #36)
   ------------------------------------------------------------------ */
export function AnimatedNumber({ value, className = '' }: { value: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const avant = useRef(value)
  useEffect(() => {
    const el = ref.current
    if (!el || avant.current === value) return
    el.style.setProperty('--dir', value > avant.current ? '1' : '-1')
    el.classList.remove('is-animating')
    void el.offsetWidth // rejoue l'animation
    el.classList.add('is-animating')
    avant.current = value
  }, [value])
  return (
    <span ref={ref} className={`t-number ${className}`}>
      {value}
    </span>
  )
}

/* ------------------------------------------------------------------
   Coche qui se dessine (transitions.dev #10)
   ------------------------------------------------------------------ */
export function SuccessCheck({ animer = true, className = '' }: { animer?: boolean; className?: string }) {
  return (
    <span className={`t-success-check ${className}`} data-state={animer ? 'in' : 'idle'} aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" className="size-4">
        <path d="m5 12.5 4.5 4.5L19 7.5" />
      </svg>
    </span>
  )
}

/* ------------------------------------------------------------------
   Toasts (transitions.dev #22)
   ------------------------------------------------------------------ */
type Toast = { id: number; titre: string; texte?: string; ouvert: boolean }
type ToastApi = { notifier: (titre: string, texte?: string) => void }

const ToastContext = createContext<ToastApi>({ notifier: () => {} })

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const compteur = useRef(0)

  const fermer = useCallback((id: number) => {
    setToasts((l) => l.map((t) => (t.id === id ? { ...t, ouvert: false } : t)))
    window.setTimeout(() => setToasts((l) => l.filter((t) => t.id !== id)), 400)
  }, [])

  const notifier = useCallback(
    (titre: string, texte?: string) => {
      const id = ++compteur.current
      setToasts((l) => [...l.slice(-2), { id, titre, texte, ouvert: false }])
      requestAnimationFrame(() =>
        requestAnimationFrame(() => setToasts((l) => l.map((t) => (t.id === id ? { ...t, ouvert: true } : t)))),
      )
      window.setTimeout(() => fermer(id), 4500)
    },
    [fermer],
  )

  return (
    <ToastContext.Provider value={{ notifier }}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-0 z-[1200] flex flex-col items-center gap-2 p-4 sm:items-end"
        role="status"
        aria-live="polite"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`t-toast pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border border-line bg-surface p-4 shadow-pop ${t.ouvert ? 'is-open' : ''}`}
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-dark text-white">
              <CheckCircleIcon className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-bold text-ink">{t.titre}</p>
              {t.texte && <p className="truncate text-sm text-muted">{t.texte}</p>}
            </div>
            <button
              type="button"
              onClick={() => fermer(t.id)}
              aria-label={tr('Fermer la notification', 'إغلاق الإشعار')}
              className="-mt-1 -me-1 grid size-9 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-ink focus-visible:outline-3 focus-visible:outline-brand"
            >
              <XIcon className="size-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast(): ToastApi {
  return useContext(ToastContext)
}

/** Petite vibration sur mobile, si disponible et autorisée. */
export function vibrer(ms = 40) {
  try {
    navigator.vibrate?.(ms)
  } catch {
    /* non supporté */
  }
}

/* ------------------------------------------------------------------
   counter-rolls (tasteskill) : les chiffres tournent une fois, comme un
   compteur, quand la rangée arrive à l'écran, puis s'arrêtent sur la vraie
   valeur. Au repos, sans script ou en mouvement réduit : la valeur écrite.
   ------------------------------------------------------------------ */
export function CounterRolls({ value, className = '' }: { value: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [enCours, setEnCours] = useState(false)
  const fait = useRef(false)

  useEffect(() => {
    const el = ref.current
    if (!el || fait.current) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (window.matchMedia('(max-width: 40rem)').matches) return // sur téléphone, les chiffres restent
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        io.disconnect()
        fait.current = true
        setEnCours(true)
      },
      { threshold: 0.4 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    const el = ref.current
    if (!enCours || !el) return
    const anims: Animation[] = []
    el.querySelectorAll<HTMLElement>('.mo-cr__strip').forEach((strip) => {
      const tours = Number(strip.dataset.tours)
      const col = Number(strip.dataset.col)
      const a = strip.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${-tours * 10}em)` }], {
        duration: 1400 + col * 140,
        easing: 'cubic-bezier(.2, .8, .2, 1)',
        fill: 'forwards',
      })
      // la dernière case est le même chiffre que la première : annuler à la fin ne change rien à l'écran
      a.finished.then(() => a.cancel(), () => {})
      anims.push(a)
    })
    return () => anims.forEach((a) => a.cancel())
  }, [enCours])

  let col = 0
  return (
    <span ref={ref} className={`mo-cr ${className}`} aria-label={value} role="text">
      {[...value].map((ch, i) => {
        if (!/\d/.test(ch))
          return (
            <span key={i} className="mo-cr__ch" aria-hidden="true">
              {ch}
            </span>
          )
        const cible = Number(ch)
        const tours = Math.min(4, 1 + col)
        const c = col++
        return (
          <span key={i} className="mo-cr__col" aria-hidden="true">
            <span className="mo-cr__strip" data-tours={tours} data-col={c}>
              {Array.from({ length: tours * 10 + 1 }, (_, d) => (
                <span key={d}>{(cible + d) % 10}</span>
              ))}
            </span>
          </span>
        )
      })}
    </span>
  )
}
