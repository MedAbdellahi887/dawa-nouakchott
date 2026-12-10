import { Fragment, useEffect, useState, type ReactNode } from 'react'

export type Langue = 'fr' | 'ar'

const CLE = 'dawa-langue'

function lire(): Langue {
  try {
    return localStorage.getItem(CLE) === 'ar' ? 'ar' : 'fr'
  } catch {
    return 'fr'
  }
}

let courante: Langue = lire()
const abonnes = new Set<(l: Langue) => void>()

function appliquer(l: Langue) {
  document.documentElement.lang = l
  document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr'
}
appliquer(courante)

/** Langue de l'interface en ce moment. */
export function langue(): Langue {
  return courante
}

/** Le texte dans la langue choisie : tr('Bonjour', 'مرحبا'). */
export function tr(fr: string, ar: string): string {
  return courante === 'ar' ? ar : fr
}

/** Format des nombres : chiffres latins dans les deux langues, comme sur les prix en Mauritanie. */
export function nombre(n: number): string {
  return new Intl.NumberFormat(courante === 'ar' ? 'ar-MR-u-nu-latn' : 'fr-FR').format(n)
}

export function changerLangue(l: Langue) {
  courante = l
  try {
    localStorage.setItem(CLE, l)
  } catch {
    // stockage indisponible (navigation privée) : le choix vaut pour cette visite
  }
  appliquer(l)
  abonnes.forEach((f) => f(l))
}

export function useLangue(): Langue {
  const [l, setL] = useState(courante)
  useEffect(() => {
    abonnes.add(setL)
    return () => {
      abonnes.delete(setL)
    }
  }, [])
  return l
}

/** Redessine toute l'interface quand la langue change. */
export function AvecLangue({ children }: { children: ReactNode }) {
  const l = useLangue()
  return <Fragment key={l}>{children}</Fragment>
}
