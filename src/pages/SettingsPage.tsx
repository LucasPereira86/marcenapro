import { useState, useEffect } from 'react'
import { Save } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'

export default function SettingsPage() {
    const { user } = useAuth()
    const [companyName, setCompanyName] = useState('')
    const [phone, setPhone] = useState('')
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [saved, setSaved] = useState(false)

    useEffect(() => {
        if (!user) return

        async function loadProfile() {
            const { data } = await supabase
                .from('profiles')
                .select('company_name, phone')
                .eq('id', user!.id)
                .single()

            if (data) {
                setCompanyName(data.company_name || '')
                setPhone(data.phone || '')
            }
            setLoading(false)
        }

        loadProfile()
    }, [user])

    const handleSave = async () => {
        if (!user) return
        setSaving(true)

        // Update profile
        const { error } = await supabase
            .from('profiles')
            .upsert({
                id: user.id,
                company_name: companyName,
                phone: phone,
            })

        setSaving(false)

        if (error) {
            alert('Erro ao salvar: ' + error.message)
        } else {
            setSaved(true)
            setTimeout(() => setSaved(false), 3000)
        }
    }

    if (loading) {
        return (
            <div className="card" style={{ padding: '2rem', textAlign: 'center' }}>
                <p className="text-muted">Carregando perfil...</p>
            </div>
        )
    }

    return (
        <>
            <div className="page-header">
                <div>
                    <h1 className="page-title">Configurações</h1>
                    <p className="page-subtitle">Gerencie sua conta e empresa</p>
                </div>
            </div>

            <div className="card mb-2">
                <h3 className="card-title mb-2">Dados da Empresa</h3>
                <div className="form-row">
                    <div className="form-group">
                        <label className="form-label">Nome da Empresa</label>
                        <input
                            type="text"
                            className="form-input"
                            value={companyName}
                            onChange={(e) => setCompanyName(e.target.value)}
                            placeholder="Ex: Marcenaria Silva"
                        />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Telefone</label>
                        <input
                            type="text"
                            className="form-input"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="(34) 99999-9999"
                        />
                    </div>
                </div>
                <div className="form-group">
                    <label className="form-label">Email</label>
                    <input
                        type="email"
                        className="form-input"
                        value={user?.email || ''}
                        disabled
                        style={{ opacity: 0.5 }}
                    />
                </div>
                <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                    <Save size={16} /> {saving ? 'Salvando...' : 'Salvar Alterações'}
                </button>
            </div>

            {saved && (
                <div className="toast success">
                    ✅ Configurações salvas com sucesso!
                </div>
            )}
        </>
    )
}
