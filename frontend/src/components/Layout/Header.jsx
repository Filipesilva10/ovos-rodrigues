import { useLocation } from 'react-router-dom';

const TITLES = {
  '/dashboard': { title: 'Dashboard',         icon: '📊' },
  '/clients':   { title: 'Clientes',           icon: '👥' },
  '/suppliers': { title: 'Fornecedores',       icon: '🚚' },
  '/products':  { title: 'Produtos',           icon: '📦' },
  '/stock':     { title: 'Controle de Estoque',icon: '🥚' },
  '/sales':     { title: 'Vendas',             icon: '🛒' },
  '/financial': { title: 'Financeiro',         icon: '💰' },
};

export default function Header({ onMenuClick }) {
  const { pathname } = useLocation();
  const page = TITLES[pathname] || { title: 'Ovos Rodrigues', icon: '🥚' };

  const dateStr = new Date().toLocaleDateString('pt-BR', {
    weekday: 'long', day: '2-digit', month: 'long', year: 'numeric',
  });

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-gray-100 shadow-sm">
      <div className="flex items-center justify-between px-6 h-16">
        <div className="flex items-center gap-3">
          {/* Hamburger mobile */}
          <button
            onClick={onMenuClick}
            className="lg:hidden btn btn-ghost btn-sm text-lg"
          >
            ☰
          </button>
          <span className="text-xl">{page.icon}</span>
          <h2 className="font-semibold text-gray-800 text-base">{page.title}</h2>
        </div>
        <span className="text-xs text-gray-400 hidden sm:block capitalize">{dateStr}</span>
      </div>
    </header>
  );
}
