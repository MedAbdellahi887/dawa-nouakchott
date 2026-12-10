import type { Session } from '@supabase/supabase-js'
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { supabase, type Profil } from './supabase'

type AuthState = {
  session: Session | null
  profil: Profil | null
  /** true quand on sait si l'utilisateur est connecté et qu'on a son profil */
  pret: boolean
  deconnexion: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [sessionChargee, setSessionChargee] = useState(false)
  const [profil, setProfil] = useState<Profil | null>(null)
  /** id de l'utilisateur pour lequel le profil a été chargé */
  const [profilPour, setProfilPour] = useState<string | null>(null)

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
    await supabase.auth.signOut()
  }, [])

  const pret = sessionChargee && (!userId || profilPour === userId)
  return <AuthContext.Provider value={{ session, profil: userId && profilPour === userId ? profil : null, pret, deconnexion }}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth doit être utilisé dans <AuthProvider>')
  return ctx
}

export function espaceDe(profil: Profil | null): string {
  return profil?.role === 'pharmacie' ? '/pharmacie' : '/patient'
}
