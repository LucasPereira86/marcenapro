import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

export default function RegisterPage() {
    const { signUp } = useAuth()
    const navigate = useNavigate()
    const [companyName, setCompanyName] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setError('')
        setLoading(true)

        const { error: err } = await signUp(email, password, companyName)
        if (err) {
            setError(err)
            setLoading(false)
        } else {
            navigate('/dashboard')
        }
    }

    return (
        <div className="auth-layout">
            <div className="auth-card">
                <div className="auth-logo">
                    <div className="sidebar-logo-icon" style={{ width: 44, height: 44, fontSize: '1.2rem' }}>M</div>
                </div>
                <h1 className="auth-title">Criar sua conta</h1>
                <p className="auth-subtitle">Comece a gerenciar seus orçamentos de móveis planejados</p>

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label className="form-label" htmlFor="reg-company">Nome da Empresa</label>
                        <input
                            id="reg-company"
                            type="text"
                            className="form-input"
                            placeholder="Sua marcenaria"
                            value={companyName}
                            onChange={(e) => setCompanyName(e.target.value)}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label" htmlFor="reg-email">Email</label>
                        <input
                            id="reg-email"
                            type="email"
                            className="form-input"
                            placeholder="seu@email.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label" htmlFor="reg-password">Senha</label>
                        <input
                            id="reg-password"
                            type="password"
                            className="form-input"
                            placeholder="Mínimo 6 caracteres"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            minLength={6}
                        />
                    </div>

                    {error && <p className="form-error mb-2">{error}</p>}

                    <button type="submit" className="btn btn-primary btn-full btn-lg" disabled={loading}>
                        {loading ? 'Criando conta...' : 'Criar Conta Grátis'}
                    </button>
                </form>

                <p className="auth-footer">
                    Já tem uma conta? <Link to="/login">Fazer login</Link>
                </p>
            </div>
        </div>
    )
}
