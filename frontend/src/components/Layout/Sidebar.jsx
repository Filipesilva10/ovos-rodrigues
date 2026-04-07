import { NavLink } from 'react-router-dom';

const NAV = [
  {
    group: 'Visão Geral',
    items: [{ to: '/dashboard', icon: '📊', label: 'Dashboard' }],
  },
  {
    group: 'Cadastros',
    items: [
      { to: '/clients',   icon: '👥', label: 'Clientes' },
      { to: '/suppliers', icon: '🚚', label: 'Fornecedores' },
      { to: '/products',  icon: '📦', label: 'Produtos' },
    ],
  },
  {
    group: 'Operações',
    items: [
      { to: '/stock', icon: '🥚', label: 'Estoque' },
      { to: '/sales', icon: '🛒', label: 'Vendas' },
    ],
  },
  {
    group: 'Financeiro',
    items: [{ to: '/financial', icon: '💰', label: 'Financeiro' }],
  },
];

export default function Sidebar({ isOpen, onClose }) {
  return (
    <>
      {/* Overlay mobile */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      <nav
        className={`
          fixed top-0 left-0 h-full w-60 bg-gray-900 flex flex-col z-50
          transition-transform duration-300 ease-in-out
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}
          lg:translate-x-0 lg:static lg:z-auto
        `}
      >
        {/* Logo */}
        <div className="px-5 py-5 border-b border-gray-800">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">🥚</span>
            <div>
              <h1 className="text-white font-bold text-sm leading-tight">Ovos Rodrigues</h1>
              <p className="text-gray-500 text-xs">Sistema de Gestão</p>
            </div>
          </div>
        </div>

        {/* Nav */}
        <div className="flex-1 overflow-y-auto py-4 px-3">
          {NAV.map((section) => (
            <div key={section.group} className="mb-5">
              <p className="text-gray-600 text-xs font-bold uppercase tracking-widest px-3 mb-1.5">
                {section.group}
              </p>
              {section.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium
                     transition-all duration-150 mb-0.5
                     ${isActive
                       ? 'bg-brand-500/15 text-brand-400 border-l-[3px] border-brand-400 pl-[9px]'
                       : 'text-gray-400 hover:bg-gray-800 hover:text-gray-100'
                     }`
                  }
                >
                  <span className="text-base w-5 text-center flex-shrink-0">{item.icon}</span>
                  {item.label}
                </NavLink>
              ))}
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-gray-800">
          <p className="text-gray-600 text-xs text-center">v2.0 · Ovos Rodrigues ERP</p>
        </div>
      </nav>
    </>
  );
}
