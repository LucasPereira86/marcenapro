import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'

export interface Client {
    id: string
    name: string
    email: string
    phone: string
    address: string
    city: string
    notes: string
    status: string
    created_at: string
    quotes_count?: number
    // New fields
    cpf_cnpj?: string
    zip_code?: string
    street?: string
    number?: string
    neighborhood?: string
    state?: string
    complement?: string
}

export type ClientInput = Omit<Client, 'id' | 'created_at' | 'quotes_count'>

export function useClients() {
    const { user } = useAuth()
    const [clients, setClients] = useState<Client[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    const load = useCallback(async () => {
        if (!user) return
        setLoading(true)
        setError(null)

        // Get clients with count of quotes
        const { data, error } = await supabase
            .from('clients')
            .select('*, quotes(count)')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })

        if (error) {
            console.error('Erro ao carregar clientes:', error)
            setError(error.message)
        } else if (data) {
            setClients(data.map((c: any) => ({
                ...c,
                quotes_count: c.quotes?.[0]?.count ?? 0,
            })))
        }
        setLoading(false)
    }, [user])

    useEffect(() => { load() }, [load])

    const create = async (input: ClientInput) => {
        if (!user) return { error: 'Não autenticado' }
        const { error } = await supabase
            .from('clients')
            .insert({ ...input, user_id: user.id })
        if (!error) await load()
        return { error: error?.message ?? null }
    }

    const update = async (id: string, input: Partial<ClientInput>) => {
        const { error } = await supabase
            .from('clients')
            .update(input)
            .eq('id', id)
        if (!error) await load()
        return { error: error?.message ?? null }
    }

    const remove = async (id: string) => {
        const { error } = await supabase
            .from('clients')
            .delete()
            .eq('id', id)
        if (!error) await load()
        return { error: error?.message ?? null }
    }

    return { clients, loading, error, reload: load, create, update, remove }
}
