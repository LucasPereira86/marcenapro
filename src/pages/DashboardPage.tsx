import { Link } from 'react-router-dom'
import {
    FileText, Users, DollarSign, TrendingUp, Plus
} from 'lucide-react'
import { useDashboardStats } from '../hooks/useQuotes'

const STATUS_MAP: Record<string, { label: string; badge: string }> = {
    rascunho: { label: 'Rascunho', badge: 'badge-muted' },
    enviado: { label: 'Enviado', badge: 'badge-blue' },
    aprovado: { label: 'Aprovado', badge: 'badge-green' },
    producao: { label: 'Produção', badge: 'badge-orange' },
    entregue: { label: 'Entregue', badge: 'badge-purple' },
}

function formatCurrency(value: number) {
    return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

export default function DashboardPage() {
    const { stats, loading } = useDashboardStats()

    const STAT_CARDS = [
        { label: 'Orçamentos', value: String(stats.totalQuotes), icon: FileText, color: 'gold' },
        { label: 'Clientes', value: String(stats.totalClients), icon: Users, color: 'blue' },
        { label: 'Faturamento', value: formatCurrency(stats.totalRevenue), icon: DollarSign, color: 'green' },
        { label: 'Conversão', value: stats.conversionRate + '%', icon: TrendingUp, color: 'purple' },
    ]

    return (
        <>
            <div className="page-header">
                <div>
                    <h1 className="page-title">Dashboard</h1>
                    <p className="page-subtitle">Visão geral do seu negócio</p>
                </div>
                <Link to="/quotes/new" className="btn btn-primary">
                    <Plus size={16} /> Novo Orçamento
                </Link>
            </div>

            {/* Stats */}
            <div className="stats-grid">
                {STAT_CARDS.map((stat, i) => (
                    <div key={i} className="card">
                        <div className="card-header">
                            <div className={`stat-icon ${stat.color}`}>
                                <stat.icon size={20} />
                            </div>
                        </div>
                        <div className="card-value">{loading ? '...' : stat.value}</div>
                        <div className="text-muted text-sm">{stat.label}</div>
                    </div>
                ))}
            </div>

            {/* Recent Quotes */}
            <div className="table-wrap">
                <div className="table-header">
                    <h2 className="table-title">Orçamentos Recentes</h2>
                    <Link to="/quotes" className="btn btn-secondary btn-sm">Ver Todos</Link>
                </div>

                {loading ? (
                    <div style={{ padding: '2rem', textAlign: 'center' }}>
                        <p className="text-muted">Carregando...</p>
                    </div>
                ) : stats.recentQuotes.length === 0 ? (
                    <div style={{ padding: '2rem', textAlign: 'center' }}>
                        <p className="text-muted">Nenhum orçamento ainda. Crie o primeiro!</p>
                    </div>
                ) : (
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Cliente</th>
                                <th>Projeto</th>
                                <th>Valor</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {stats.recentQuotes.map((q) => (
                                <tr key={q.id}>
                                    <td className="table-name">{q.client_name || '—'}</td>
                                    <td>{q.title || '—'}</td>
                                    <td className="font-bold">{formatCurrency(Number(q.total))}</td>
                                    <td>
                                        <span className={`badge ${STATUS_MAP[q.status]?.badge || 'badge-muted'}`}>
                                            {STATUS_MAP[q.status]?.label || q.status}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </>
    )
}
