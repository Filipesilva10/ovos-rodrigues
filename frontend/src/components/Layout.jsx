import { NavLink, Outlet, useLocation } from 'react-router-dom'

const pageTitles = {
  '/': 'Dashboard',
  '/fornecedores': 'Fornecedores',
  '/clientes': 'Clientes',
  '/produtos': 'Produtos',
  '/estoque': 'Estoque',
  '/vendas': 'Vendas',
  '/financeiro': 'Financeiro',
}

const IconDash = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
    <rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>
  </svg>
)
const IconBox = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/>
  </svg>
)
const IconUsers = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/>
    <circle cx="9" cy="7" r="4"/>
    <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/>
  </svg>
)
const IconTruck = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/>
    <circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/>
  </svg>
)
const IconPackage = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <line x1="16.5" y1="9.4" x2="7.5" y2="4.21"/>
    <path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/>
    <polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/>
  </svg>
)
const IconWarehouse = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>
    <polyline points="9 22 9 12 15 12 15 22"/>
  </svg>
)
const IconShoppingCart = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/>
    <path d="M1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6"/>
  </svg>
)
const IconDollar = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <line x1="12" y1="1" x2="12" y2="23"/>
    <path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/>
  </svg>
)

export default function Layout() {
  const location = useLocation()
  const title = pageTitles[location.pathname] || 'Ovos Rodrigues'

  return (
    <div className="layout">
      <nav className="sidebar">
        <div className="sidebar-logo">
          <h1>🥚 Ovos Rodrigues</h1>
          <p>Sistema de Gestão</p>
        </div>
        <div className="sidebar-nav">
          <div className="nav-section">
            <div className="nav-section-title">Geral</div>
            <NavLink to="/" end className={({isActive})=>'nav-link'+(isActive?' active':'')}><IconDash />Dashboard</NavLink>
          </div>
          <div className="nav-section">
            <div className="nav-section-title">Cadastros</div>
            <NavLink to="/fornecedores" className={({isActive})=>'nav-link'+(isActive?' active':'')}><IconTruck />Fornecedores</NavLink>
            <NavLink to="/clientes" className={({isActive})=>'nav-link'+(isActive?' active':'')}><IconUsers />Clientes</NavLink>
            <NavLink to="/produtos" className={({isActive})=>'nav-link'+(isActive?' active':'')}><IconPackage />Produtos</NavLink>
          </div>
          <div className="nav-section">
            <div className="nav-section-title">Operações</div>
            <NavLink to="/estoque" className={({isActive})=>'nav-link'+(isActive?' active':'')}><IconWarehouse />Estoque</NavLink>
            <NavLink to="/vendas" className={({isActive})=>'nav-link'+(isActive?' active':'')}><IconShoppingCart />Vendas</NavLink>
          </div>
          <div className="nav-section">
            <div className="nav-section-title">Financeiro</div>
            <NavLink to="/financeiro" className={({isActive})=>'nav-link'+(isActive?' active':'')}><IconDollar />Financeiro</NavLink>
          </div>
        </div>
      </nav>
      <div className="main">
        <header className="topbar">
          <h2>{title}</h2>
        </header>
        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
