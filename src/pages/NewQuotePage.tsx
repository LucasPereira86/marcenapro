import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Plus, Trash2, Save } from 'lucide-react'
import { useQuotes, type QuoteInput } from '../hooks/useQuotes'
import { useClients } from '../hooks/useClients'
import { maskPhone } from '../utils/masks'

interface FormItem {
    id: string
    room: string
    description: string
    material: string
    width: string
    height: string
    depth: string
    unitPrice: string
    quantity: string
}

function newItem(): FormItem {
    return {
        id: crypto.randomUUID(),
        room: '', description: '', material: 'MDF',
        width: '', height: '', depth: '',
        unitPrice: '', quantity: '1',
    }
}

function parseNum(str: string): number {
    const n = parseFloat(str.replace(',', '.'))
    return isNaN(n) ? 0 : n
}

export default function NewQuotePage() {
    const navigate = useNavigate()
    const { create } = useQuotes()
    const { clients } = useClients()
    const [clientId, setClientId] = useState('')
    const [clientName, setClientName] = useState('')
    const [clientPhone, setClientPhone] = useState('')
    const [clientEmail, setClientEmail] = useState('')
    const [title, setTitle] = useState('')
    const [notes, setNotes] = useState('')
    const [items, setItems] = useState<FormItem[]>([newItem()])
    const [saving, setSaving] = useState(false)

    // Auto-fill client info when selecting existing client
    const handleClientSelect = (id: string) => {
        setClientId(id)
        if (id === '') return
        const c = clients.find(c => c.id === id)
        if (c) {
            setClientName(c.name)
            setClientPhone(c.phone)
            setClientEmail(c.email)
        }
    }

    const updateItem = (id: string, field: keyof FormItem, value: string) => {
        setItems(prev => prev.map(i => i.id === id ? { ...i, [field]: value } : i))
    }

    const removeItem = (id: string) => {
        if (items.length <= 1) return
        setItems(prev => prev.filter(i => i.id !== id))
    }

    const addItem = () => setItems(prev => [...prev, newItem()])

    const itemTotal = (item: FormItem) => parseNum(item.unitPrice) * parseNum(item.quantity)
    const grandTotal = items.reduce((sum, i) => sum + itemTotal(i), 0)

    const formatCurrency = (value: number) =>
        value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

    const handleSave = async () => {
        if (!clientName.trim() || !title.trim()) {
            alert('Preencha o nome do cliente e o título do projeto.')
            return
        }

        setSaving(true)

        const input: QuoteInput = {
            client_id: clientId || null,
            client_name: clientName,
            client_phone: clientPhone,
            client_email: clientEmail,
            title,
            notes,
            items: items.map((item, idx) => ({
                room: item.room,
                description: item.description,
                material: item.material,
                width: parseNum(item.width),
                height: parseNum(item.height),
                depth: parseNum(item.depth),
                unit_price: parseNum(item.unitPrice),
                quantity: parseInt(item.quantity) || 1,
                total: itemTotal(item),
                sort_order: idx,
            })),
        }

        const { error } = await create(input)
        setSaving(false)

        if (error) {
            alert('Erro ao salvar: ' + error)
        } else {
            navigate('/quotes')
        }
    }

    return (
        <>
            <div className="page-header">
                <div className="flex items-center gap-md">
                    <button className="btn btn-ghost" onClick={() => navigate('/quotes')}>
                        <ArrowLeft size={18} />
                    </button>
                    <div>
                        <h1 className="page-title">Novo Orçamento</h1>
                        <p className="page-subtitle">Preencha os dados do orçamento</p>
                    </div>
                </div>
                <div className="flex gap-sm">
                    <button className="btn btn-secondary" onClick={() => navigate('/quotes')}>Cancelar</button>
                    <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                        <Save size={16} /> {saving ? 'Salvando...' : 'Salvar Orçamento'}
                    </button>
                </div>
            </div>

            {/* Client Info */}
            <div className="card mb-2">
                <h3 className="card-title mb-2">Dados do Cliente</h3>

                {clients.length > 0 && (
                    <div className="form-group">
                        <label className="form-label">Cliente cadastrado (opcional)</label>
                        <select className="form-select" value={clientId} onChange={(e) => handleClientSelect(e.target.value)}>
                            <option value="">Novo cliente / digitar manualmente</option>
                            {clients.map(c => (
                                <option key={c.id} value={c.id}>{c.name} — {c.phone || c.email}</option>
                            ))}
                        </select>
                    </div>
                )}

                <div className="form-row">
                    <div className="form-group">
                        <label className="form-label">Nome do Cliente *</label>
                        <input type="text" className="form-input" placeholder="Nome completo"
                            value={clientName} onChange={(e) => setClientName(e.target.value)} />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Telefone / WhatsApp</label>
                        <input type="text" className="form-input" placeholder="(34) 99999-9999"
                            value={clientPhone} onChange={(e) => setClientPhone(maskPhone(e.target.value))} />
                    </div>
                </div>
                <div className="form-row">
                    <div className="form-group">
                        <label className="form-label">Email</label>
                        <input type="email" className="form-input" placeholder="email@cliente.com"
                            value={clientEmail} onChange={(e) => setClientEmail(e.target.value)} />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Título do Projeto *</label>
                        <input type="text" className="form-input" placeholder="Ex: Cozinha Planejada"
                            value={title} onChange={(e) => setTitle(e.target.value)} />
                    </div>
                </div>
            </div>

            {/* Items */}
            <div className="card mb-2">
                <div className="flex items-center justify-between mb-2">
                    <h3 className="card-title">Itens do Orçamento</h3>
                    <button className="btn btn-secondary btn-sm" onClick={addItem}>
                        <Plus size={14} /> Adicionar Item
                    </button>
                </div>

                {items.map((item, idx) => (
                    <div key={item.id} style={{
                        padding: '1rem', marginBottom: '0.75rem',
                        background: 'var(--bg-input)', borderRadius: 'var(--radius-md)',
                        border: '1px solid var(--border)',
                    }}>
                        <div className="flex items-center justify-between mb-1">
                            <span className="text-sm font-bold text-gold">Item {idx + 1}</span>
                            {items.length > 1 && (
                                <button className="btn btn-ghost" onClick={() => removeItem(item.id)}><Trash2 size={14} /></button>
                            )}
                        </div>

                        <div className="form-row">
                            <div className="form-group">
                                <label className="form-label">Cômodo</label>
                                <select className="form-select" value={item.room} onChange={(e) => updateItem(item.id, 'room', e.target.value)}>
                                    <option value="">Selecione...</option>
                                    <option value="cozinha">Cozinha</option>
                                    <option value="quarto">Quarto</option>
                                    <option value="sala">Sala</option>
                                    <option value="banheiro">Banheiro</option>
                                    <option value="escritorio">Escritório</option>
                                    <option value="lavanderia">Lavanderia</option>
                                    <option value="closet">Closet</option>
                                    <option value="area_gourmet">Área Gourmet</option>
                                    <option value="outro">Outro</option>
                                </select>
                            </div>
                            <div className="form-group">
                                <label className="form-label">Descrição</label>
                                <input type="text" className="form-input" placeholder="Ex: Armário superior 3 portas"
                                    value={item.description} onChange={(e) => updateItem(item.id, 'description', e.target.value)} />
                            </div>
                        </div>

                        <div className="form-row">
                            <div className="form-group">
                                <label className="form-label">Material</label>
                                <select className="form-select" value={item.material} onChange={(e) => updateItem(item.id, 'material', e.target.value)}>
                                    <option value="MDF">MDF</option>
                                    <option value="MDP">MDP</option>
                                    <option value="Madeira Maciça">Madeira Maciça</option>
                                    <option value="Compensado">Compensado</option>
                                    <option value="Outro">Outro</option>
                                </select>
                            </div>
                            <div className="form-group">
                                <label className="form-label">Quantidade</label>
                                <input type="number" className="form-input" min="1"
                                    value={item.quantity} onChange={(e) => updateItem(item.id, 'quantity', e.target.value)} />
                            </div>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '1rem' }}>
                            <div className="form-group">
                                <label className="form-label">Largura (cm)</label>
                                <input type="text" className="form-input" placeholder="0"
                                    value={item.width} onChange={(e) => updateItem(item.id, 'width', e.target.value)} />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Altura (cm)</label>
                                <input type="text" className="form-input" placeholder="0"
                                    value={item.height} onChange={(e) => updateItem(item.id, 'height', e.target.value)} />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Profundidade (cm)</label>
                                <input type="text" className="form-input" placeholder="0"
                                    value={item.depth} onChange={(e) => updateItem(item.id, 'depth', e.target.value)} />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Valor Unit. (R$)</label>
                                <input type="text" className="form-input" placeholder="0,00"
                                    value={item.unitPrice} onChange={(e) => updateItem(item.id, 'unitPrice', e.target.value)} />
                            </div>
                        </div>

                        <div style={{ textAlign: 'right', marginTop: '0.5rem' }}>
                            <span className="text-sm text-muted">Subtotal: </span>
                            <span className="font-bold text-gold">{formatCurrency(itemTotal(item))}</span>
                        </div>
                    </div>
                ))}
            </div>

            {/* Total + Notes */}
            <div className="card mb-2">
                <div className="form-group">
                    <label className="form-label">Observações</label>
                    <textarea className="form-textarea" placeholder="Condições de pagamento, prazo de entrega..."
                        value={notes} onChange={(e) => setNotes(e.target.value)} />
                </div>

                <div style={{
                    padding: '1rem 1.5rem', background: 'rgba(200, 155, 60, 0.08)',
                    borderRadius: 'var(--radius-md)', border: '1px solid var(--border-gold)',
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                }}>
                    <span className="font-bold" style={{ fontSize: '1rem' }}>Total do Orçamento</span>
                    <span className="text-gold font-bold" style={{ fontSize: '1.5rem' }}>{formatCurrency(grandTotal)}</span>
                </div>
            </div>
        </>
    )
}
