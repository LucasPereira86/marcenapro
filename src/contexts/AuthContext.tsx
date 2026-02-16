import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { supabase } from '../lib/supabase'

interface User {
    id: string
    email: string
}

interface AuthContextType {
    user: User | null
    loading: boolean
    signIn: (email: string, password: string) => Promise<{ error: string | null }>
    signUp: (email: string, password: string, companyName: string) => Promise<{ error: string | null }>
    signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        // Try Supabase session with a timeout to prevent hanging
        const timeout = setTimeout(() => {
            // If still loading after 5s, stop loading (show login)
            setLoading(false)
        }, 5000)

        supabase.auth.getSession()
            .then(({ data: { session } }) => {
                clearTimeout(timeout)
                if (session?.user) {
                    setUser({ id: session.user.id, email: session.user.email || '' })
                }
                setLoading(false)
            })
            .catch(() => {
                clearTimeout(timeout)
                setLoading(false)
            })

        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            if (session?.user) {
                setUser({ id: session.user.id, email: session.user.email || '' })
            } else {
                setUser(null)
            }
            setLoading(false)
        })

        return () => {
            clearTimeout(timeout)
            subscription.unsubscribe()
        }
    }, [])

    const signIn = async (email: string, password: string) => {
        try {
            const { error } = await supabase.auth.signInWithPassword({ email, password })
            return { error: error?.message ?? null }
        } catch (err: any) {
            return { error: err?.message || 'Erro de conexão' }
        }
    }

    const signUp = async (email: string, password: string, companyName: string) => {
        try {
            const { error } = await supabase.auth.signUp({
                email,
                password,
                options: { data: { company_name: companyName } }
            })
            return { error: error?.message ?? null }
        } catch (err: any) {
            return { error: err?.message || 'Erro de conexão' }
        }
    }

    const signOut = async () => {
        try {
            await supabase.auth.signOut()
        } catch {
            // Even if signOut fails, clear local state
        }
        setUser(null)
    }

    return (
        <AuthContext.Provider value={{ user, loading, signIn, signUp, signOut }}>
            {children}
        </AuthContext.Provider>
    )
}

export function useAuth() {
    const ctx = useContext(AuthContext)
    if (!ctx) throw new Error('useAuth must be used within AuthProvider')
    return ctx
}
