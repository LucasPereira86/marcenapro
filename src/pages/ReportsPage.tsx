import { useState, useEffect } from 'react'
import { BarChart3, TrendingUp, DollarSign, FileText } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'

interface MonthlyData {
    month: string
    value: number
    year: number
    monthIndex: number
}

function formatCurrency(value: number) {
    return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

export default function ReportsPage() {
    const { user } = useAuth()
    const [data, setData] = useState<MonthlyData[]>([])
    const [loading, setLoading] = useState(true)
    const [ticketAvg, setTicketAvg] = useState(0)
    const [conversionRate, setConversionRate] = useState(0)

    useEffect(() => {
        if (!user) return

        async function loadReports() {
            // Fetch all quotes for the last 6 months
            const { data: quotes } = await supabase
                .from('quotes')
                .select('total, created_at, status')
                .eq('user_id', user!.id)
                .order('created_at', { ascending: true })

            if (!quotes) {
                setLoading(false)
                return
            }

            // Initialize last 6 months buckets
            const last6Months = Array.from({ length: 6 }, (_, i) => {
                const d = new Date()
                d.setMonth(d.getMonth() - (5 - i))
                return {
                    month: d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''),
                    year: d.getFullYear(),
                    monthIndex: d.getMonth(),
                    value: 0
                }
            })

            let approvedCount = 0
            let totalAmountApproved = 0

            quotes.forEach(q => {
                const date = new Date(q.created_at)
                const amount = Number(q.total)

                // Only count approved/paid for revenue
                const isApproved = ['aprovado', 'producao', 'entregue'].includes(q.status)

                if (isApproved) {
                    approvedCount++
                    totalAmountApproved += amount

                    // Find month bucket
                    const bucket = last6Months.find(m =>
                        m.monthIndex === date.getMonth() && m.year === date.getFullYear()
                    )
                    if (bucket) {
                        bucket.value += amount
                    }
                }
            })

            setData(last6Months)
            setTicketAvg(approvedCount > 0 ? totalAmountApproved / approvedCount : 0)
            setConversionRate(quotes.length > 0 ? Math.round((approvedCount / quotes.length) * 100) : 0)
            setLoading(false)
        }

        loadReports()
    }, [user])

    const totalRevenue = data.reduce((s, d) => s + d.value, 0)
    const avgMonthly = totalRevenue / (data.filter(d => d.value > 0).length || 1) // Avoid div by zero if empty
    const max = Math.max(...data.map(d => d.value), 1) // Avoid div by zero

    if (loading) {
        return (
            <div className="card" style={{ padding: '2rem', textAlign: 'center' }}>
                <p className="text-muted">Carregando relatórios...</p>
            </div>
        )
    }

    return (
        <>
            <div className="page-header">
                <div>
                    <h1 className="page-title">Relatórios</h1>
                    <p className="page-subtitle">Análise do seu negócio (últimos 6 meses)</p>
                </div>
            </div>

            {/* Summary Cards */}
            <div className="stats-grid">
                <div className="card">
                    <div className="card-header">
                        <div className="stat-icon green"><DollarSign size={20} /></div>
                    </div>
                    <div className="card-value">{formatCurrency(totalRevenue)}</div>
                    <div className="text-muted text-sm">Faturamento (6 meses)</div>
                </div>
                <div className="card">
                    <div className="card-header">
                        <div className="stat-icon blue"><TrendingUp size={20} /></div>
                    </div>
                    <div className="card-value">{formatCurrency(avgMonthly)}</div>
                    <div className="text-muted text-sm">Média Mensal</div>
                </div>
                <div className="card">
                    <div className="card-header">
                        <div className="stat-icon gold"><FileText size={20} /></div>
                    </div>
                    <div className="card-value">{formatCurrency(ticketAvg)}</div>
                    <div className="text-muted text-sm">Ticket Médio</div>
                </div>
                <div className="card">
                    <div className="card-header">
                        <div className="stat-icon purple"><BarChart3 size={20} /></div>
                    </div>
                    <div className="card-value">{conversionRate}%</div>
                    <div className="text-muted text-sm">Taxa de Conversão</div>
                </div>
            </div>

            {/* Simple Bar Chart */}
            <div className="card">
                <h3 className="card-title mb-2">Faturamento Mensal</h3>
                {totalRevenue === 0 ? (
                    <div style={{ height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <p className="text-muted">Sem dados suficientes para exibir o gráfico.</p>
                    </div>
                ) : (
                    <div style={{ display: 'flex', alignItems: 'flex-end', gap: '0.5rem', height: 200, padding: '1rem 0' }}>
                        {data.map((d, i) => (
                            <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.4rem' }}>
                                <span style={{ fontSize: '0.65rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
                                    {d.value > 0 ? formatCurrency(d.value).replace('R$\u00a0', '') : ''}
                                </span>
                                <div
                                    style={{
                                        width: '100%',
                                        maxWidth: 60,
                                        height: `${(d.value / max) * 140}px`,
                                        background: d.value > 0
                                            ? `linear-gradient(180deg, var(--gold), var(--gold-dark))`
                                            : 'var(--border)', // Empty months show a tiny line or just border color? No, 0 height is fine, but lets give it min-height 1px
                                        borderRadius: 'var(--radius-sm) var(--radius-sm) 0 0',
                                        transition: 'height 0.5s ease',
                                        minHeight: d.value > 0 ? 0 : 2
                                    }}
                                />
                                <span style={{ fontSize: '0.7rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'capitalize' }}>
                                    {d.month}
                                </span>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </>
    )
}
