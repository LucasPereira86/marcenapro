import { useState } from 'react'
import { Plus, Search, Phone, Mail, MoreVertical, Trash2, Edit2, X } from 'lucide-react'
import { useClients, type ClientInput } from '../hooks/useClients'
import { maskPhone, maskCEP, maskCPFCNPJ } from '../utils/masks'

const EMPTY_CLIENT: ClientInput = {
    name: '', email: '', phone: '', address: '', city: '', notes: '', status: 'ativo',
}

export default function ClientsPage() {
    const { clients, loading, error, create, update, remove } = useClients()
    const [search, setSearch] = useState('')
    const [showForm, setShowForm] = useState(false)
    const [editingId, setEditingId] = useState<string | null>(null)
    const [form, setForm] = useState<ClientInput>(EMPTY_CLIENT)
    const [saving, setSaving] = useState(false)
    const [menuOpen, setMenuOpen] = useState<string | null>(null)

    const filtered = clients.filter(c =>
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        c.email.toLowerCase().includes(search.toLowerCase()) ||
        c.city.toLowerCase().includes(search.toLowerCase())
    )

    const openNew = () => {
        setForm(EMPTY_CLIENT)
        setEditingId(null)
        setShowForm(true)
    }

    const openEdit = (c: typeof clients[0]) => {
        setForm({ name: c.name, email: c.email, phone: c.phone, address: c.address, city: c.city, notes: c.notes, status: c.status })
        setEditingId(c.id)
        setShowForm(true)
        setMenuOpen(null)
    }

    const handleSave = async () => {
        setSaving(true)
        let res
        if (editingId) {
            res = await update(editingId, form)
        } else {
            res = await create(form)
        }
        setSaving(false)

        if (res.error) {
            alert('Erro ao salvar: ' + res.error)
        } else {
            setShowForm(false)
        }
    }

    const handleDelete = async (id: string) => {
        if (!confirm('Excluir este cliente?')) return
        await remove(id)
        setMenuOpen(null)
    }

    const setField = (field: keyof ClientInput, value: string) =>
        setForm(prev => ({ ...prev, [field]: value }))

    return (
        <>
            <div className="page-header">
                <div>
                    <h1 className="page-title">Clientes</h1>
                    <p className="page-subtitle">{clients.length} clientes cadastrados</p>
                </div>
                <button className="btn btn-primary" onClick={openNew}>
                    <Plus size={16} /> Novo Cliente
                </button>
            </div>

            <div className="search-box mb-2">
                <Search />
                <input
                    type="text"
                    className="form-input"
                    placeholder="Buscar por nome, email ou cidade..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
            </div>

            {error && (
                <div className="card mb-2" style={{ padding: '1rem', border: '1px solid var(--red)', background: 'rgba(239, 68, 68, 0.1)' }}>
                    <p style={{ color: 'var(--red)', fontWeight: 600 }}>Erro ao carregar clientes: {error}</p>
                </div>
            )}

            {loading ? (
                <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
                    <p className="text-muted">Carregando clientes...</p>
                </div>
            ) : filtered.length === 0 ? (
                <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
                    <p className="text-muted">
                        {clients.length === 0 ? 'Nenhum cliente cadastrado ainda.' : 'Nenhum resultado encontrado.'}
                    </p>
                    {clients.length === 0 && (
                        <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={openNew}>
                            <Plus size={16} /> Cadastrar Primeiro Cliente
                        </button>
                    )}
                </div>
            ) : (
                <div className="table-wrap">
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Nome</th>
                                <th>Contato</th>
                                <th>Cidade</th>
                                <th>Orçamentos</th>
                                <th>Status</th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map((c) => (
                                <tr key={c.id}>
                                    <td className="table-name">{c.name}</td>
                                    <td>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                                            {c.email && <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.8rem' }}><Mail size={12} /> {c.email}</span>}
                                            {c.phone && <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.8rem' }}><Phone size={12} /> {c.phone}</span>}
                                        </div>
                                    </td>
                                    <td>{c.city || '—'}</td>
                                    <td>{c.quotes_count ?? 0}</td>
                                    <td>
                                        <span className={`badge ${c.status === 'ativo' ? 'badge-green' : 'badge-muted'}`}>
                                            {c.status}
                                        </span>
                                    </td>
                                    <td style={{ position: 'relative' }}>
                                        <button className="btn btn-ghost" onClick={() => setMenuOpen(menuOpen === c.id ? null : c.id)}>
                                            <MoreVertical size={16} />
                                        </button>
                                        {menuOpen === c.id && (
                                            <div style={{
                                                position: 'absolute', right: 0, top: '100%', zIndex: 20,
                                                background: 'var(--bg-card)', border: '1px solid var(--border)',
                                                borderRadius: 'var(--radius-md)', padding: '0.25rem', minWidth: 140,
                                                boxShadow: 'var(--shadow-lg)',
                                            }}>
                                                <button className="btn btn-ghost btn-sm" style={{ width: '100%', justifyContent: 'flex-start' }}
                                                    onClick={() => openEdit(c)}>
                                                    <Edit2 size={14} /> Editar
                                                </button>
                                                <button className="btn btn-ghost btn-sm" style={{ width: '100%', justifyContent: 'flex-start', color: '#ef4444' }}
                                                    onClick={() => handleDelete(c.id)}>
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

            {/* Modal de Novo/Editar Cliente */}
            {showForm && (
                <div className="modal-overlay" onClick={() => setShowForm(false)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3 className="modal-title">{editingId ? 'Editar Cliente' : 'Novo Cliente'}</h3>
                            <button className="btn btn-ghost" onClick={() => setShowForm(false)}><X size={18} /></button>
                        </div>
                        <div className="modal-body">
                            <div className="form-row">
                                <div className="form-group">
                                    <label className="form-label">Nome *</label>
                                    <input className="form-input" placeholder="Nome completo" value={form.name}
                                        onChange={(e) => setField('name', e.target.value)} required />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">CPF / CNPJ</label>
                                    <input className="form-input" placeholder="000.000.000-00" value={form.cpf_cnpj || ''}
                                        onChange={(e) => setField('cpf_cnpj', maskCPFCNPJ(e.target.value))} />
                                </div>
                            </div>
                            <div className="form-row">
                                <div className="form-group">
                                    <label className="form-label">Email</label>
                                    <input className="form-input" type="email" placeholder="email@cliente.com" value={form.email}
                                        onChange={(e) => setField('email', e.target.value)} />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Telefone</label>
                                    <input className="form-input" placeholder="(34) 99999-9999" value={form.phone}
                                        onChange={(e) => setField('phone', maskPhone(e.target.value))} />
                                </div>
                            </div>

                            {/* Endereço */}
                            <h4 className="font-bold text-sm mb-2 mt-2 text-gold">Endereço</h4>
                            <div className="form-row">
                                <div className="form-group">
                                    <label className="form-label">CEP</label>
                                    <input className="form-input" placeholder="00000-000" value={form.zip_code || ''}
                                        onChange={(e) => setField('zip_code', maskCEP(e.target.value))} />
                                </div>
                                <div className="form-group" style={{ flex: 2 }}>
                                    <label className="form-label">Rua / Logradouro</label>
                                    <input className="form-input" placeholder="Rua..." value={form.address}
                                        onChange={(e) => setField('address', e.target.value)} />
                                </div>
                                <div className="form-group" style={{ flex: 0.5 }}>
                                    <label className="form-label">Número</label>
                                    <input className="form-input" placeholder="123" value={form.number || ''}
                                        onChange={(e) => setField('number', e.target.value)} />
                                </div>
                            </div>

                            <div className="form-row">
                                <div className="form-group">
                                    <label className="form-label">Bairro</label>
                                    <input className="form-input" placeholder="Bairro" value={form.neighborhood || ''}
                                        onChange={(e) => setField('neighborhood', e.target.value)} />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Cidade</label>
                                    <input className="form-input" placeholder="Cidade" value={form.city}
                                        onChange={(e) => setField('city', e.target.value)} />
                                </div>
                                <div className="form-group" style={{ flex: 0.5 }}>
                                    <label className="form-label">UF</label>
                                    <input className="form-input" placeholder="MG" maxLength={2} value={form.state || ''}
                                        onChange={(e) => setField('state', e.target.value.toUpperCase())} />
                                </div>
                            </div>

                            <div className="form-group">
                                <label className="form-label">Complemento</label>
                                <input className="form-input" placeholder="Apto, Bloco..." value={form.complement || ''}
                                    onChange={(e) => setField('complement', e.target.value)} />
                            </div>

                            <div className="form-group">
                                <label className="form-label">Observações</label>
                                <textarea className="form-textarea" placeholder="Anotações..." value={form.notes}
                                    onChange={(e) => setField('notes', e.target.value)} />
                            </div>
                        </div>
                        <div className="modal-footer">
                            <button className="btn btn-secondary" onClick={() => setShowForm(false)}>Cancelar</button>
                            <button className="btn btn-primary" onClick={handleSave} disabled={saving || !form.name.trim()}>
                                {saving ? 'Salvando...' : editingId ? 'Salvar' : 'Cadastrar'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    )
}
