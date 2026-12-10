export const QUARTIERS = [
  'Tevragh Zeina',
  'Ksar',
  'Arafat',
  'Dar Naim',
  'Sebkha',
  'Toujounine',
  'Riyad',
  'El Mina',
  'Teyarett',
]

export function ilYa(dateIso: string, now: number): string {
  const minutes = Math.max(0, Math.floor((now - new Date(dateIso).getTime()) / 60000))
  if (minutes < 1) return "à l'instant"
  if (minutes < 60) return `il y a ${minutes} min`
  const heures = Math.floor(minutes / 60)
  if (heures < 24) return `il y a ${heures} h`
  const jours = Math.floor(heures / 24)
  return `il y a ${jours} j`
}

export function formatPrix(prix: number): string {
  return `${new Intl.NumberFormat('fr-FR').format(prix)} MRU`
}

export function telHref(tel: string): string {
  return `tel:${tel.replace(/[^\d+]/g, '')}`
}
