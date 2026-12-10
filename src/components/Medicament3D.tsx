import { useEffect, useRef, useState } from 'react'
import { imageDe, renduDe, specDe } from '../lib/medicaments'
import { useTheme } from '../lib/theme'

type Controle = { setPalette: (p: Palette) => void; ready: () => Promise<unknown>; destroy: () => void }
type Palette = { bg: string; surface: string; ink: string; accent: string }
type Produit = { mount: (el: HTMLElement, opts: Record<string, unknown>) => Controle }

// Le moteur de rendu (public/3d/objects) est chargé à la demande, hors du bundle Vite
const MOTEUR = '/3d/objects/product-render/build.js'
let moteur: Promise<{ loadProduct: (url: string) => Promise<Produit> }> | null = null
function chargerMoteur() {
  moteur ??= import(/* @vite-ignore */ MOTEUR)
  return moteur
}

function paletteDuTheme(): Palette {
  const css = getComputedStyle(document.documentElement)
  const v = (n: string) => css.getPropertyValue(n).trim()
  return { bg: v('--c-surface'), surface: v('--c-surface-2'), ink: v('--c-ink'), accent: v('--c-brand') }
}

/**
 * Le médicament en 3D. `vivant` : le modèle tourne doucement (ordinateur seulement ; sur téléphone
 * et en mouvement réduit, le moteur garde une image fixe). Sinon, l'image pré-calculée.
 */
export function Medicament3D({ nom, vivant = false, className = '' }: { nom: string; vivant?: boolean; className?: string }) {
  const rendu = renduDe(nom)
  const { theme } = useTheme()
  const sombre = theme === 'dark'
  const cadre = useRef<HTMLDivElement>(null)
  const controle = useRef<Controle | null>(null)
  const [pret, setPret] = useState(false)
  const label = `${rendu.forme}, ${nom}`

  useEffect(() => {
    if (!vivant || !cadre.current) return
    const el = cadre.current
    let fini = false
    setPret(false)
    chargerMoteur()
      .then((m) => m.loadProduct(specDe(rendu.modele)))
      .then((p) => {
        if (fini) return
        const c = p.mount(el, { place: 'card', color: rendu.couleur, mode: 'auto', params: { turn: 1 }, palette: paletteDuTheme() })
        controle.current = c
        return c.ready().then(() => !fini && setPret(true))
      })
      .catch(() => {}) // l'image pré-calculée reste affichée
    return () => {
      fini = true
      controle.current?.destroy()
      controle.current = null
      el.replaceChildren()
    }
  }, [vivant, rendu.modele, rendu.couleur])

  // Le fond du rendu suit le thème
  useEffect(() => {
    controle.current?.setPalette(paletteDuTheme())
  }, [theme])

  return (
    <div className={`relative ${className}`} role="img" aria-label={label}>
      <img
        src={imageDe(rendu, sombre, !vivant)}
        alt=""
        aria-hidden="true"
        decoding="async"
        loading="lazy"
        draggable={false}
        className={`size-full object-contain transition-opacity duration-300 ${pret ? 'opacity-0' : 'opacity-100'}`}
      />
      {vivant && <div ref={cadre} className="absolute inset-0" aria-hidden="true" />}
    </div>
  )
}
