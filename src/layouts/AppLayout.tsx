import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
    LayoutDashboard, FileText, Users, BarChart3,
    Settings, LogOut, Menu, X, Bell
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'

const NAV_ITEMS = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/quotes', icon: FileText, label: 'Orçamentos' },
    { to: '/clients', icon: Users, label: 'Clientes' },
    { to: '/reports', icon: BarChart3, label: 'Relatórios' },
    { to: '/settings', icon: Settings, label: 'Configurações' },
]

export default function AppLayout() {
    const { user, signOut } = useAuth()
    const [sidebarOpen, setSidebarOpen] = useState(false)
    const navigate = useNavigate()

    const handleSignOut = async () => {
        await signOut()
        navigate('/login')
    }

    const initials = user?.email?.slice(0, 2).toUpperCase() || 'MP'

    return (
        <div className="app-layout">
            {/* Sidebar */}
            <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
                <div className="sidebar-logo">
                    <div className="sidebar-logo-icon">M</div>
                    <div className="sidebar-logo-text">
                        <span className="sidebar-logo-name">MarcenaPro</span>
                        <span className="sidebar-logo-sub">Gestão de Marcenaria</span>
                    </div>
                </div>

                <nav className="sidebar-nav">
                    <div className="sidebar-section">
                        <div className="sidebar-section-title">Menu Principal</div>
                        {NAV_ITEMS.map((item) => (
                            <NavLink
                                key={item.to}
                                to={item.to}
                                className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                                onClick={() => setSidebarOpen(false)}
                            >
                                <item.icon />
                                {item.label}
                            </NavLink>
                        ))}
                    </div>
                </nav>

                <div className="sidebar-footer">
                    <button className="sidebar-link w-full" onClick={handleSignOut}>
                        <LogOut />
                        Sair
                    </button>
                </div>
            </aside>

            {/* Main Area */}
            <div className="main-area">
                <header className="header">
                    <div className="header-left">
                        <button className="mobile-toggle" onClick={() => setSidebarOpen(!sidebarOpen)}>
                            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
                        </button>
                    </div>

                    <div className="header-right">
                        <button className="btn btn-ghost" title="Notificações">
                            <Bell size={18} />
                        </button>
                        <div className="header-avatar" title={user?.email || ''}>
                            {initials}
                        </div>
                    </div>
                </header>

                <main className="content">
                    <Outlet />
                </main>
            </div>

            {/* Mobile overlay */}
            {sidebarOpen && (
                <div
                    className="modal-overlay"
                    style={{ zIndex: 49, backdropFilter: 'none' }}
                    onClick={() => setSidebarOpen(false)}
                />
            )}
        </div>
    )
}
