import { nombre, tr } from './langue'

export type Point = { lat: number; lng: number }
export type Quartier = Point & { nom: string }

/** Centres approximatifs des quartiers de Nouakchott (démo). */
export const QUARTIERS: Quartier[] = [
  { nom: 'Tevragh Zeina', lat: 18.1035, lng: -15.977 },
  { nom: 'Ksar', lat: 18.1005, lng: -15.952 },
  { nom: 'Arafat', lat: 18.053, lng: -15.959 },
  { nom: 'Dar Naim', lat: 18.121, lng: -15.93 },
  { nom: 'Sebkha', lat: 18.0745, lng: -15.983 },
  { nom: 'Toujounine', lat: 18.079, lng: -15.896 },
  { nom: 'Riyad', lat: 18.018, lng: -15.956 },
  { nom: 'El Mina', lat: 18.043, lng: -15.99 },
  { nom: 'Teyarett', lat: 18.133, lng: -15.956 },
]

const QUARTIERS_AR: Record<string, string> = {
  'Tevragh Zeina': 'تفرغ زينة',
  Ksar: 'لكصر',
  Arafat: 'عرفات',
  'Dar Naim': 'دار النعيم',
  Sebkha: 'السبخة',
  Toujounine: 'توجنين',
  Riyad: 'الرياض',
  'El Mina': 'الميناء',
  Teyarett: 'تيارت',
}

/** Nom du quartier dans la langue de l'interface (la base garde le nom en français). */
export function nomQuartier(nom: string | null | undefined): string {
  if (!nom) return ''
  return tr(nom, QUARTIERS_AR[nom] ?? nom)
}

export const NOUAKCHOTT: Point = { lat: 18.0858, lng: -15.965 }

export function centreQuartier(nom: string | null | undefined): Point | null {
  const q = QUARTIERS.find((x) => x.nom === nom)
  return q ? { lat: q.lat, lng: q.lng } : null
}

export function point(lat: number | null | undefined, lng: number | null | undefined): Point | null {
  return typeof lat === 'number' && typeof lng === 'number' ? { lat, lng } : null
}

export function distanceKm(a: Point, b: Point): number {
  const R = 6371
  const rad = (d: number) => (d * Math.PI) / 180
  const dLat = rad(b.lat - a.lat)
  const dLng = rad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

export function formatDistance(km: number): string {
  if (km < 1) return `${Math.max(50, Math.round((km * 1000) / 50) * 50)} ${tr('m', 'م')}`
  return `${tr(km.toFixed(1).replace('.', ','), km.toFixed(1))} ${tr('km', 'كم')}`
}

export function ilYa(dateIso: string, now: number): string {
  const minutes = Math.max(0, Math.floor((now - new Date(dateIso).getTime()) / 60000))
  if (minutes < 1) return tr("à l'instant", 'الآن')
  if (minutes < 60) return tr(`il y a ${minutes} min`, `منذ ${minutes} د`)
  const heures = Math.floor(minutes / 60)
  if (heures < 24) return tr(`il y a ${heures} h`, `منذ ${heures} س`)
  const jours = Math.floor(heures / 24)
  return tr(`il y a ${jours} j`, `منذ ${jours} يوم`)
}

export function formatPrix(prix: number): string {
  return `${nombre(prix)} ${tr('MRU', 'أوقية')}`
}

export function telHref(tel: string): string {
  return `tel:${tel.replace(/[^\d+]/g, '')}`
}

export function itineraireHref(p: Point): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`
}

export function initiales(nom: string): string {
  const mots = nom.trim().split(/\s+/).filter(Boolean)
  if (!mots.length) return '?'
  return (mots[0][0] + (mots[1]?.[0] ?? '')).toUpperCase()
}

/** Lien de partage WhatsApp (wa.me) avec un texte prêt à envoyer. */
export function whatsappHref(texte: string): string {
  return `https://wa.me/?text=${encodeURIComponent(texte)}`
}
