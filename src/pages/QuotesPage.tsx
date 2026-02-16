import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Search, MoreVertical, Trash2, FileText, Share2, Image as ImageIcon } from 'lucide-react'
import { useQuotes } from '../hooks/useQuotes'
import type { Quote } from '../hooks/useQuotes'
import { generateQuotePDF } from '../services/quotePdf'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import QuotePhotosModal from '../components/QuotePhotosModal'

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

function formatDate(dateStr: string) {
    return new Date(dateStr).toLocaleDateString('pt-BR')
}

export default function QuotesPage() {
    const { user } = useAuth()
    const { quotes, loading, updateStatus, remove, getById } = useQuotes()
    const [search, setSearch] = useState('')
    const [statusFilter, setStatusFilter] = useState('all')
    const [menuOpen, setMenuOpen] = useState<string | null>(null)
    const [generatingPdf, setGeneratingPdf] = useState(false)
    const [photosModalQuote, setPhotosModalQuote] = useState<{ id: string, title: string } | null>(null)

    const filtered = quotes.filter(q => {
        const matchSearch = q.client_name.toLowerCase().includes(search.toLowerCase()) ||
            q.title.toLowerCase().includes(search.toLowerCase())
        const matchStatus = statusFilter === 'all' || q.status === statusFilter
        return matchSearch && matchStatus
    })

    const totalValue = filtered.reduce((sum, q) => sum + Number(q.total || 0), 0)

    const handleStatusChange = async (id: string, status: string) => {
        await updateStatus(id, status)
        setMenuOpen(null)
    }

    const handleDelete = async (id: string) => {
        if (!confirm('Excluir este orçamento?')) return
        await remove(id)
        setMenuOpen(null)
    }

    const handleDownloadPdf = async (id: string) => {
        setMenuOpen(null)
        setGeneratingPdf(true)
        try {
            // 1. Get full quote with items
            const { data: quote, error } = await getById(id)
            if (error || !quote) {
                alert('Erro ao carregar dados do orçamento.')
                setGeneratingPdf(false)
                return
            }

            // 2. Get profile for company info
            let profile = null
            if (user) {
                const { data, error } = await supabase
                    .from('profiles')
                    .select('company_name, phone')
                    .eq('id', user.id)
                    .single()

                if (error) {
                    console.error('Erro ao buscar perfil:', error)
                    alert('Aviso: Não foi possível carregar os dados da empresa. O PDF usará dados padrão.')
                } else if (!data?.company_name) {
                    alert('Aviso: Nome da empresa não configurado. Vá em Configurações para adicionar.')
                }

                if (data) {
                    profile = { ...data, email: user.email }
                }
            }

            // 3. Generate PDF
            await generateQuotePDF(quote, profile)

        } catch (err) {
            console.error(err)
            alert('Erro ao gerar PDF.')
        } finally {
            setGeneratingPdf(false)
        }
    }

    const handleWhatsApp = (quote: Quote) => {
        setMenuOpen(null)
        if (!quote.client_phone) {
            alert('Cliente sem telefone cadastrado.')
            return
        }

        // Clean phone number (remove non-digits)
        const phone = quote.client_phone.replace(/\D/g, '')

        const message = `Olá ${quote.client_name}!
Segue o orçamento para o projeto *${quote.title}*.

Valor Total: *${formatCurrency(Number(quote.total))}*
Validade: ${quote.valid_until ? formatDate(quote.valid_until) : '15 dias'}

Qualquer dúvida estou à disposição!`

        const url = `https://wa.me/55${phone}?text=${encodeURIComponent(message)}`
        window.open(url, '_blank')
    }

    return (
        <>
            <div className="page-header">
                <div>
                    <h1 className="page-title">Orçamentos</h1>
                    <p className="page-subtitle">
                        {filtered.length} orçamentos • Total: {formatCurrency(totalValue)}
                    </p>
                </div>
                <Link to="/quotes/new" className="btn btn-primary">
                    <Plus size={16} /> Novo Orçamento
                </Link>
            </div>

            <div className="flex gap-md mb-2" style={{ flexWrap: 'wrap' }}>
                <div className="search-box" style={{ flex: 1, minWidth: 200 }}>
                    <Search />
                    <input type="text" className="form-input" placeholder="Buscar cliente ou projeto..."
                        value={search} onChange={(e) => setSearch(e.target.value)} />
                </div>
                <select className="form-select" style={{ width: 180 }}
                    value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                    <option value="all">Todos os status</option>
                    <option value="rascunho">Rascunho</option>
                    <option value="enviado">Enviado</option>
                    <option value="aprovado">Aprovado</option>
                    <option value="producao">Em Produção</option>
                    <option value="entregue">Entregue</option>
                </select>
            </div>

            {generatingPdf && (
                <div className="card mb-2" style={{ padding: '0.75rem', background: 'var(--bg-card)', border: '1px solid var(--border-gold)', color: 'var(--gold)' }}>
                    Gerando PDF... aguarde.
                </div>
            )}

            {loading ? (
                <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
                    <p className="text-muted">Carregando orçamentos...</p>
                </div>
            ) : filtered.length === 0 ? (
                <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
                    <p className="text-muted">
                        {quotes.length === 0 ? 'Nenhum orçamento criado ainda.' : 'Nenhum resultado encontrado.'}
                    </p>
                    {quotes.length === 0 && (
                        <Link to="/quotes/new" className="btn btn-primary" style={{ marginTop: '1rem' }}>
                            <Plus size={16} /> Criar Primeiro Orçamento
                        </Link>
                    )}
                </div>
            ) : (
                <div className="table-wrap">
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Cliente</th>
                                <th>Projeto</th>
                                <th>Valor</th>
                                <th>Data</th>
                                <th>Status</th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map((q) => (
                                <tr key={q.id}>
                                    <td className="table-name">{q.client_name || '—'}</td>
                                    <td>{q.title || '—'}</td>
                                    <td className="font-bold">{formatCurrency(Number(q.total))}</td>
                                    <td>{formatDate(q.created_at)}</td>
                                    <td>
                                        <span className={`badge ${STATUS_MAP[q.status]?.badge || 'badge-muted'}`}>
                                            {STATUS_MAP[q.status]?.label || q.status}
                                        </span>
                                    </td>
                                    <td style={{ position: 'relative' }}>
                                        <button className="btn btn-ghost" onClick={() => setMenuOpen(menuOpen === q.id ? null : q.id)}>
                                            <MoreVertical size={16} />
                                        </button>
                                        {menuOpen === q.id && (
                                            <div style={{
                                                position: 'absolute', right: 0, top: '100%', zIndex: 20,
                                                background: 'var(--bg-card)', border: '1px solid var(--border)',
                                                borderRadius: 'var(--radius-md)', padding: '0.25rem', minWidth: 200,
                                                boxShadow: 'var(--shadow-lg)',
                                            }}>
                                                <button className="btn btn-ghost btn-sm" style={{ width: '100%', justifyContent: 'flex-start', color: 'var(--gold)' }}
                                                    onClick={() => handleDownloadPdf(q.id)}>
                                                    <FileText size={14} /> Baixar PDF
                                                </button>
                                                <button className="btn btn-ghost btn-sm" style={{ width: '100%', justifyContent: 'flex-start', color: 'var(--green)' }}
                                                    onClick={() => handleWhatsApp(q)}>
                                                    <Share2 size={14} /> Enviar WhatsApp
                                                </button>
                                                <button className="btn btn-ghost btn-sm" style={{ width: '100%', justifyContent: 'flex-start' }}
                                                    onClick={() => {
                                                        setMenuOpen(null)
                                                        setPhotosModalQuote({ id: q.id, title: q.title })
                                                    }}>
                                                    <ImageIcon size={14} /> Fotos / Anexos
                                                </button>

                                                <div style={{ padding: '0.3rem 0.5rem', fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600 }}>Alterar status</div>
                                                {Object.entries(STATUS_MAP).map(([key, val]) => (
                                                    <button key={key} className="btn btn-ghost btn-sm"
                                                        style={{ width: '100%', justifyContent: 'flex-start', opacity: q.status === key ? 0.5 : 1 }}
                                                        onClick={() => handleStatusChange(q.id, key)}>
                                                        <span className={`badge ${val.badge}`} style={{ fontSize: '0.65rem' }}>{val.label}</span>
                                                    </button>
                                                ))}
                                                <div style={{ borderTop: '1px solid var(--border)', margin: '0.25rem 0' }} />
                                                <button className="btn btn-ghost btn-sm" style={{ width: '100%', justifyContent: 'flex-start', color: '#ef4444' }}
                                                    onClick={() => handleDelete(q.id)}>
                                                    <Trash2 size={14} /> Excluir
                                                </button>
                                            </div>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {photosModalQuote && (
                <QuotePhotosModal
                    quoteId={photosModalQuote.id}
                    quoteTitle={photosModalQuote.title}
                    onClose={() => setPhotosModalQuote(null)}
                />
            )}
        </>
    )
}
