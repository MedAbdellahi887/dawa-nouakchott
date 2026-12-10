import type { Session } from '@supabase/supabase-js'
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { supabase, type Profil } from './supabase'

type AuthState = {
  session: Session | null
  profil: Profil | null
  /** true quand on sait si l'utilisateur est connecté et qu'on a son profil */
  pret: boolean
  deconnexion: () => Promise<void>
  /** true juste après « Se déconnecter » : les pages protégées renvoient à l'accueil */
  sortie: boolean
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [sessionChargee, setSessionChargee] = useState(false)
  const [profil, setProfil] = useState<Profil | null>(null)
  /** id de l'utilisateur pour lequel le profil a été chargé */
  const [profilPour, setProfilPour] = useState<string | null>(null)
  const [sortie, setSortie] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setSessionChargee(true)
    })
    // Pas d'appel async dans ce callback (recommandation supabase-js)
    const { data } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s)
      setSessionChargee(true)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const userId = session?.user.id
  useEffect(() => {
    if (!userId) {
      setProfil(null)
      setProfilPour(null)
      return
    }
    setSortie(false)
    let annule = false
    supabase
      .from('profiles')
      .select('id, role, nom, telephone, pharmacie_id')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data }) => {
        if (annule) return
        setProfil((data as Profil | null) ?? null)
        setProfilPour(userId)
      })
    return () => {
      annule = true
    }
  }, [userId])

  const deconnexion = useCallback(async () => {
    setSortie(true)
    // local : ne déconnecte que cet onglet, pas les autres appareils ou onglets
    await supabase.auth.signOut({ scope: 'local' })
  }, [])

  const pret = sessionChargee && (!userId || profilPour === userId)
  return <AuthContext.Provider value={{ session, profil: userId && profilPour === userId ? profil : null, pret, deconnexion, sortie: sortie && !userId }}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth doit être utilisé dans <AuthProvider>')
  return ctx
}

export function espaceDe(profil: Profil | null): string {
  return profil?.role === 'pharmacie' ? '/pharmacie' : '/patient'
}
