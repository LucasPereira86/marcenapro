import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'

export interface QuoteItem {
    id?: string
    quote_id?: string
    room: string
    description: string
    material: string
    width: number
    height: number
    depth: number
    unit_price: number
    quantity: number
    total: number
    sort_order: number
}

export interface Quote {
    id: string
    client_id: string | null
    client_name: string
    client_phone: string
    client_email: string
    title: string
    status: string
    total: number
    notes: string
    valid_until: string | null
    created_at: string
    updated_at: string
    items?: QuoteItem[]
}

export interface QuoteInput {
    client_id?: string | null
    client_name: string
    client_phone: string
    client_email: string
    title: string
    status?: string
    notes: string
    items: Omit<QuoteItem, 'id' | 'quote_id'>[]
}

export function useQuotes() {
    const { user } = useAuth()
    const [quotes, setQuotes] = useState<Quote[]>([])
    const [loading, setLoading] = useState(true)

    const load = useCallback(async () => {
        if (!user) return
        setLoading(true)

        const { data, error } = await supabase
            .from('quotes')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })

        if (!error && data) {
            setQuotes(data as Quote[])
        }
        setLoading(false)
    }, [user])

    useEffect(() => { load() }, [load])

    const create = async (input: QuoteInput) => {
        if (!user) return { error: 'Não autenticado', id: null }

        const total = input.items.reduce((sum, item) => sum + item.unit_price * item.quantity, 0)

        // Insert quote
        const { data, error } = await supabase
            .from('quotes')
            .insert({
                user_id: user.id,
                client_id: input.client_id || null,
                client_name: input.client_name,
                client_phone: input.client_phone,
                client_email: input.client_email,
                title: input.title,
                status: input.status || 'rascunho',
                total,
                notes: input.notes,
            })
            .select('id')
            .single()

        if (error) return { error: error.message, id: null }

        // Insert items
        if (data && input.items.length > 0) {
            const items = input.items.map((item, idx) => ({
                quote_id: data.id,
                room: item.room,
                description: item.description,
                material: item.material,
                width: item.width,
                height: item.height,
                depth: item.depth,
                unit_price: item.unit_price,
                quantity: item.quantity,
                total: item.unit_price * item.quantity,
                sort_order: idx,
            }))

            await supabase.from('quote_items').insert(items)
        }

        await load()
        return { error: null, id: data.id }
    }

    const updateStatus = async (id: string, status: string) => {
        const { error } = await supabase
            .from('quotes')
            .update({ status, updated_at: new Date().toISOString() })
            .eq('id', id)
        if (!error) await load()
        return { error: error?.message ?? null }
    }

    const remove = async (id: string) => {
        const { error } = await supabase.from('quotes').delete().eq('id', id)
        if (!error) await load()
        return { error: error?.message ?? null }
    }

    const getById = async (id: string) => {
        if (!user) return { error: 'Não autenticado', data: null }

        const { data, error } = await supabase
            .from('quotes')
            .select('*, items:quote_items(*)')
            .eq('id', id)
            .single()

        if (error) return { error: error.message, data: null }
        return { error: null, data: data as Quote }
    }

    return { quotes, loading, reload: load, create, updateStatus, remove, getById }
}

export function useDashboardStats() {
    const { user } = useAuth()
    const [stats, setStats] = useState({
        totalQuotes: 0,
        totalClients: 0,
        totalRevenue: 0,
        conversionRate: 0,
        recentQuotes: [] as Quote[],
    })
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        if (!user) return

        const fetchStats = async () => {
            setLoading(true)

            // Quotes count + sum
            const { data: quotes } = await supabase
                .from('quotes')
                .select('id, status, total, client_name, title, created_at')
                .eq('user_id', user.id)
                .order('created_at', { ascending: false })

            // Clients count
            const { count: clientsCount } = await supabase
                .from('clients')
                .select('id', { count: 'exact', head: true })
                .eq('user_id', user.id)

            const allQuotes = quotes || []
            const approved = allQuotes.filter(q => ['aprovado', 'producao', 'entregue'].includes(q.status))
            const revenue = approved.reduce((sum: number, q) => sum + Number(q.total || 0), 0)
            const rate = allQuotes.length > 0 ? Math.round((approved.length / allQuotes.length) * 100) : 0

            setStats({
                totalQuotes: allQuotes.length,
                totalClients: clientsCount || 0,
                totalRevenue: revenue,
                conversionRate: rate,
                recentQuotes: allQuotes.slice(0, 5) as Quote[],
            })
            setLoading(false)
        }

        fetchStats()
    }, [user])

    return { stats, loading }
}
