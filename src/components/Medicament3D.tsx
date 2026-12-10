import { createElement, useEffect, useState } from 'react'
import { glbDe, imageDe, renduDe } from '../lib/medicaments'
import { PauseIcon, PlayIcon } from './icons'

// <model-viewer> (Google) n'est chargé que lorsqu'un modèle s'affiche en direct
let viewer: Promise<unknown> | null = null
function chargerViewer() {
  viewer ??= import('@google/model-viewer')
  return viewer
}

function mouvementReduit() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * Le médicament en 3D, modélisé dans Blender. `vivant` : le vrai modèle, que l'on tourne au doigt ou à la
 * souris, avec une rotation lente qu'un bouton met en pause. Sinon, le rendu Cycles pré-calculé.
 */
export function Medicament3D({ nom, vivant = false, className = '' }: { nom: string; vivant?: boolean; className?: string }) {
  const rendu = renduDe(nom)
  const label = `${rendu.forme}, ${nom}`
  const [pret, setPret] = useState(false)
  const [tourne, setTourne] = useState(() => !mouvementReduit())

  useEffect(() => {
    if (!vivant) return
    let fini = false
    chargerViewer()
      .then(() => !fini && setPret(true))
      .catch(() => {}) // l'image pré-calculée reste affichée
    return () => {
      fini = true
    }
  }, [vivant])

  if (!vivant || !pret) {
    return (
      <div className={`relative ${className}`} role="img" aria-label={label}>
        <img
          src={imageDe(rendu, !vivant)}
          alt=""
          aria-hidden="true"
          decoding="async"
          loading="lazy"
          draggable={false}
          className="size-full object-contain"
        />
      </div>
    )
  }

  return (
    <div className={`relative ${className}`}>
      {createElement('model-viewer', {
        src: glbDe(rendu),
        poster: imageDe(rendu),
        alt: `${label}, modèle 3D que l’on peut faire tourner`,
        'camera-controls': '',
        'disable-zoom': '',
        'disable-pan': '',
        'interaction-prompt': 'none',
        'auto-rotate': tourne ? '' : undefined,
        'auto-rotate-delay': '0',
        'rotation-per-second': '20deg',
        'camera-orbit': '38deg 70deg auto',
        'environment-image': 'neutral',
        exposure: '1.05',
        'shadow-intensity': '0.9',
        'shadow-softness': '0.9',
        loading: 'eager',
        class: 'medicament-3d size-full',
      })}
      <button
        type="button"
        onClick={() => setTourne((t) => !t)}
        className="absolute right-0 bottom-0 grid size-11 place-items-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-ink focus-visible:outline-3 focus-visible:outline-brand"
        aria-label={tourne ? 'Arrêter la rotation du modèle' : 'Faire tourner le modèle'}
        aria-pressed={!tourne}
      >
        {tourne ? <PauseIcon className="size-4" /> : <PlayIcon className="size-4" />}
      </button>
    </div>
  )
}
