import { lazy, Suspense, type ComponentProps } from 'react'
import type { Carte as CarteType } from './Carte'
import { tr } from '../lib/langue'

const CarteImpl = lazy(() => import('./Carte').then((m) => ({ default: m.Carte })))

/** Leaflet (~150 ko) n'est chargé que lorsqu'une carte s'affiche. */
export function Carte(props: ComponentProps<typeof CarteType>) {
  return (
    <Suspense
      fallback={
        <div
          className={`map animate-pulse rounded-2xl border border-line/70 bg-canvas ${props.className ?? ''}`}
          role="status"
          aria-label={tr('Chargement de la carte', 'جارٍ تحميل الخريطة')}
        />
      }
    >
      <CarteImpl {...props} />
    </Suspense>
  )
}
