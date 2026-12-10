import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

if (!url || !key) {
  throw new Error('VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY doivent être définies (voir .env.example).')
}

export const supabase = createClient(url, key)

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
