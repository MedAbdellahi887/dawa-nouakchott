import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

if (!url || !key) {
  throw new Error('VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY doivent être définies (voir .env.example).')
}

/*
  Une session par onglet.
  Par défaut, Supabase partage la session entre tous les onglets : se connecter
  en patient dans un onglet basculait l'onglet pharmacie ouvert à côté (et
  inversement). Ici chaque onglet garde sa propre session dans sessionStorage.
  Un nouvel onglet reprend la dernière connexion (copie dans localStorage), puis
  vit sa vie : ce qui se passe ailleurs ne le change plus.
*/
const BASE_CLE = 'dawa-auth'
const DEFAUT = 'dawa-auth-defaut'

function idOnglet(): string {
  let id = sessionStorage.getItem('dawa-onglet')
  if (!id) {
    id = crypto.randomUUID().slice(0, 8)
    sessionStorage.setItem('dawa-onglet', id)
    // Premier passage dans cet onglet : on reprend la dernière session connue
    const derniere = localStorage.getItem(DEFAUT)
    if (derniere) sessionStorage.setItem(BASE_CLE, derniere)
  }
  return id
}

const onglet = idOnglet()
const CLE_ONGLET = `${BASE_CLE}-${onglet}`
// La clé contient l'identifiant de l'onglet : le canal de synchronisation entre
// onglets de Supabase porte ce nom, il devient donc propre à l'onglet.
const canonique = (k: string) => (k.startsWith(CLE_ONGLET) ? BASE_CLE + k.slice(CLE_ONGLET.length) : k)

const stockageOnglet = {
  getItem: (k: string) => {
    const c = canonique(k)
    const mien = sessionStorage.getItem(c)
    if (c !== BASE_CLE || !mien) return mien
    // Même compte ouvert dans un autre onglet qui a renouvelé le jeton : on
    // reprend le plus récent, sinon l'ancien jeton serait refusé par Supabase.
    const autre = localStorage.getItem(DEFAUT)
    if (autre && autre !== mien) {
      try {
        const m = JSON.parse(mien), o = JSON.parse(autre)
        if (m.user?.id && m.user.id === o.user?.id && (o.expires_at ?? 0) > (m.expires_at ?? 0)) {
          sessionStorage.setItem(c, autre)
          return autre
        }
      } catch {
        /* valeur illisible : on garde la nôtre */
      }
    }
    return mien
  },
  setItem: (k: string, v: string) => {
    const c = canonique(k)
    sessionStorage.setItem(c, v)
    if (c === BASE_CLE) localStorage.setItem(DEFAUT, v)
  },
  removeItem: (k: string) => {
    const c = canonique(k)
    // Déconnexion : on oublie aussi la session par défaut si c'était celle-ci
    if (c === BASE_CLE && localStorage.getItem(DEFAUT) === sessionStorage.getItem(c)) localStorage.removeItem(DEFAUT)
    sessionStorage.removeItem(c)
  },
}

export const supabase = createClient(url, key, {
  auth: { storage: stockageOnglet, storageKey: CLE_ONGLET, persistSession: true, autoRefreshToken: true },
})

/** owner_id n'est pas lisible : on liste les colonnes autorisées. */
export const PHARMACIE_COLS = 'id, nom, quartier, telephone, ouverte, latitude, longitude, revendiquee'

export type Role = 'patient' | 'pharmacie'

export type Profil = {
  id: string
  role: Role
  nom: string
  telephone: string | null
  pharmacie_id: string | null
}

export type Pharmacie = {
  id: string
  nom: string
  quartier: string
  telephone: string | null
  ouverte: boolean
  latitude: number | null
  longitude: number | null
  revendiquee: boolean
}

export type Demande = {
  id: string
  medicament: string
  quartier: string | null
  patient_nom: string | null
  patient_id: string
  statut: 'ouverte' | 'fermee'
  latitude: number | null
  longitude: number | null
  created_at: string
}

export type ReponseDetail = {
  id: string
  demande_id: string
  pharmacie_id: string
  disponible: boolean
  prix: number | null
  message: string | null
  created_at: string
  pharmacie_nom: string
  pharmacie_quartier: string
  pharmacie_telephone: string | null
}
