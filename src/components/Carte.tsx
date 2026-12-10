import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect, useMemo } from 'react'
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import { NOUAKCHOTT, type Point } from '../lib/format'
import { CROSS_SVG } from './icons'

export type TypeRepere = 'pharmacie' | 'fermee' | 'dispo' | 'rupture' | 'demande' | 'moi'

export type Repere = Point & {
  id: string
  type: TypeRepere
  /** Texte court affiché sur le repère (prix, nom). */
  label?: string
  /** Nom accessible du repère. */
  titre: string
}

function echapper(t: string): string {
  return t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
}

function icone(r: Repere, actif: boolean): L.DivIcon {
  if (r.type === 'moi') {
    return L.divIcon({ html: '<span class="pin-moi"></span>', className: 'pin-wrap', iconSize: [0, 0] })
  }
  const classes = ['pin', `pin--${r.type}`, r.label ? '' : 'pin--seul', actif ? 'is-active' : ''].join(' ')
  const texte = r.label ? `<span>${echapper(r.label)}</span>` : ''
  return L.divIcon({ html: `<span class="${classes}">${CROSS_SVG}${texte}</span>`, className: 'pin-wrap', iconSize: [0, 0] })
}

function Cadrage({ points, zoomMax, cle: cleImposee }: { points: Point[]; zoomMax: number; cle?: string }) {
  const map = useMap()
  // La clé décide quand recadrer : par défaut à chaque changement de point
  const cle = cleImposee ?? points.map((p) => `${p.lat.toFixed(4)},${p.lng.toFixed(4)}`).join('|')
  useEffect(() => {
    if (points.length === 0) return
    if (points.length === 1) {
      map.setView([points[0].lat, points[0].lng], Math.min(zoomMax, 14), { animate: false })
      return
    }
    map.fitBounds(L.latLngBounds(points.map((p) => [p.lat, p.lng] as [number, number])), {
      paddingTopLeft: [72, 72],
      paddingBottomRight: [72, 32],
      maxZoom: zoomMax,
      // Sans animation : quitter la page pendant un zoom animé faisait planter Leaflet (_leaflet_pos)
      animate: false,
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cle, map, zoomMax])
  return null
}

function Selection({ onChoisir }: { onChoisir: (p: Point) => void }) {
  useMapEvents({
    click(e) {
      onChoisir({ lat: e.latlng.lat, lng: e.latlng.lng })
    },
  })
  return null
}

export function Carte({
  reperes,
  actif,
  onSelect,
  onChoisir,
  zoomMax = 15,
  className = '',
  label,
  cadrage,
}: {
  reperes: Repere[]
  actif?: string | null
  onSelect?: (id: string) => void
  /** Mode sélection : un clic sur la carte place un point. */
  onChoisir?: (p: Point) => void
  zoomMax?: number
  className?: string
  /** Description de la carte pour les lecteurs d'écran. */
  label: string
  /** Recadre seulement quand cette clé change (ex. : pas à chaque mouvement du patient). */
  cadrage?: string
}) {
  const points = useMemo(() => reperes.map(({ lat, lng }) => ({ lat, lng })), [reperes])

  return (
    <div className={`map overflow-hidden rounded-2xl border border-line/70 ${className}`} role="region" aria-label={label}>
      <MapContainer
        center={[NOUAKCHOTT.lat, NOUAKCHOTT.lng]}
        zoom={12}
        scrollWheelZoom={false}
        className="size-full"
        attributionControl
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />
        {reperes.map((r) => (
          <Marker
            key={r.id}
            position={[r.lat, r.lng]}
            icon={icone(r, actif === r.id)}
            title={r.titre}
            alt={r.titre}
            keyboard={!!onSelect}
            zIndexOffset={r.type === 'dispo' ? 500 : r.type === 'moi' ? 1000 : 0}
            eventHandlers={onSelect ? { click: () => onSelect(r.id) } : undefined}
          />
        ))}
        <Cadrage points={points} zoomMax={zoomMax} cle={cadrage} />
        {onChoisir && <Selection onChoisir={onChoisir} />}
      </MapContainer>
    </div>
  )
}
