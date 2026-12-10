/* Photographies réelles (Wikimedia Commons, licences libres : voir CREDITS et public/photos/credits.json).
   Chaque photo existe en WebP 640, 1280 et parfois 1920 px de large. */

const LARGEURS: Record<string, number[]> = {
  'pharmacie-rayons': [640, 1280, 1920],
  'nouakchott-vue-aerienne': [640, 1280],
  preparateur: [640, 1280, 1920],
  'comprimes-noir': [640, 1280, 1920],
}

export type NomPhoto = keyof typeof LARGEURS

export function Photo({
  nom,
  alt,
  sizes = '100vw',
  className = '',
  prioritaire = false,
}: {
  nom: NomPhoto
  alt: string
  sizes?: string
  className?: string
  prioritaire?: boolean
}) {
  const l = LARGEURS[nom]
  return (
    <img
      src={`/photos/${nom}-${l[1] ?? l[0]}.webp`}
      srcSet={l.map((w) => `/photos/${nom}-${w}.webp ${w}w`).join(', ')}
      sizes={sizes}
      alt={alt}
      loading={prioritaire ? 'eager' : 'lazy'}
      fetchPriority={prioritaire ? 'high' : undefined}
      decoding="async"
      draggable={false}
      className={`photo ${className}`}
    />
  )
}

/** Auteurs et licences, affichés en pied de page. */
export const CREDITS = [
  { auteur: 'Minette Lontsie', licence: 'CC BY-SA 4.0', page: 'https://commons.wikimedia.org/wiki/File:Pharmacy_in_cameroun.jpg' },
  { auteur: 'Laminesall96', licence: 'CC BY-SA 4.0', page: 'https://commons.wikimedia.org/wiki/File:Nouakchott.jpg' },
  { auteur: 'M Joko Apriyo Putro', licence: 'CC BY-SA 4.0', page: 'https://commons.wikimedia.org/wiki/File:Assistant_Pharmacist.jpg' },
  { auteur: 'Kristoferb', licence: 'CC BY-SA 3.0', page: 'https://commons.wikimedia.org/wiki/File:Generic_finasteride_tablets_cipla.jpg' },
]
