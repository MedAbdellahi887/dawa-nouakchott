import { useCallback, useEffect, useState } from 'react'

export type Theme = 'light' | 'dark'

const CLE = 'dawa-theme'

function lireChoix(): Theme | null {
  try {
    const v = localStorage.getItem(CLE)
    return v === 'light' || v === 'dark' ? v : null
  } catch {
    return null
  }
}

function themeSysteme(): Theme {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function poser(theme: Theme) {
  const html = document.documentElement
  html.dataset.theme = theme
  // La barre du navigateur prend la couleur du fond, lue dans le jeton --c-canvas
  const fond = getComputedStyle(html).getPropertyValue('--c-canvas').trim()
  if (fond) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', fond)
  window.dispatchEvent(new CustomEvent('dawa-theme', { detail: theme }))
}

function appliquer(theme: Theme, animer: boolean) {
  const html = document.documentElement
  const reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!animer || reduit) return poser(theme)

  // Le nouveau thème descend du haut de l'écran (voir ::view-transition-new dans index.css)
  if ('startViewTransition' in document) {
    html.classList.add('theme-wipe')
    const t = document.startViewTransition(() => poser(theme))
    t.finished.finally(() => html.classList.remove('theme-wipe'))
    return
  }
  // Navigateurs sans View Transitions : fondu des couleurs
  html.classList.add('theme-transition')
  window.setTimeout(() => html.classList.remove('theme-transition'), 400)
  poser(theme)
}

/** Thème courant + bascule. Suit le système tant que l'utilisateur n'a rien choisi. */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() => (document.documentElement.dataset.theme as Theme) || 'light')

  useEffect(() => {
    const surChangement = (e: Event) => setTheme((e as CustomEvent<Theme>).detail)
    window.addEventListener('dawa-theme', surChangement)

    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const surSysteme = () => {
      if (!lireChoix()) appliquer(themeSysteme(), true)
    }
    mq.addEventListener('change', surSysteme)
    return () => {
      window.removeEventListener('dawa-theme', surChangement)
      mq.removeEventListener('change', surSysteme)
    }
  }, [])

  const basculer = useCallback(() => {
    const suivant: Theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'
    try {
      localStorage.setItem(CLE, suivant)
    } catch {
      /* stockage indisponible : le choix vaut pour la session */
    }
    appliquer(suivant, true)
  }, [])

  return { theme, basculer }
}
