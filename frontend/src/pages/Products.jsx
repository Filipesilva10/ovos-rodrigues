import { useEffect, useState } from 'react';
import { productsAPI, suppliersAPI } from '../services/api';

const fmt = v => parseFloat(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const EMPTY = { name: '', product_type: 'granel', purchase_price: '0', sale_price: '0',
                supplier_id: '', packages_per_box: '', eggs_per_package: '', unit: 'caixa' };

const TYPE_CFG = {
  granel:   { label: 'Granel',   badge: 'badge-orange', desc: '1 cx = 12 cartelas × 30 = 360 ovos' },
  embalado: { label: 'Embalado', badge: 'badge-info',   desc: 'PVC c/12 (20 emb) ou c/20 (10 emb)' },
  codorna:  { label: 'Codorna',  badge: 'badge-purple', desc: 'Ovos de codorna' },
};

export default function Products() {
  const [list,      setList]      = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [modal,     setModal]     = useState(false);
  const [form,      setForm]      = useState(EMPTY);
  const [editing,   setEditing]   = useState(null);
  const [error,     setError]     = useState('');
  const [search,    setSearch]    = useState('');
  const [typeFilter,setTypeFilter]= useState('');

  const load = () => {
    setLoading(true);
    Promise.all([productsAPI.getAll(), suppliersAPI.getAll()])
      .then(([p, s]) => { setList(p.data); setSuppliers(s.data); })
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const openNew  = () => { setForm(EMPTY); setEditing(null); setError(''); setModal(true); };
  const openEdit = (p) => {
    setForm({ ...p, purchase_price: p.purchase_price || '0', sale_price: p.sale_price || '0',
               packages_per_box: p.packages_per_box || '', eggs_per_package: p.eggs_per_package || '',
               supplier_id: p.supplier_id || '' });
    setEditing(p.id); setError(''); setModal(true);
  };
  const close = () => setModal(false);

  const save = async (e) => {
    e.preventDefault(); setError('');
    try {
      const payload = {
        ...form,
        packages_per_box: form.packages_per_box ? parseInt(form.packages_per_box) : null,
        eggs_per_package: form.eggs_per_package ? parseInt(form.eggs_per_package) : null,
        supplier_id:      form.supplier_id || null,
      };
      editing ? await productsAPI.update(editing, payload) : await productsAPI.create(payload);
      load(); close();
    } catch (err) { setError(err.message); }
  };

  const remove = async (id) => {
    if (!confirm('Desativar este produto?')) return;
    await productsAPI.remove(id); load();
  };

  const filtered = list.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) &&
    (typeFilter === '' || p.product_type === typeFilter)
  );

  // Dicas de embalagem por tipo selecionado
  const getPackagingHint = () => {
    if (form.product_type === 'embalado') {
      const ppb = parseInt(form.packages_per_box) || 0;
      const epp = parseInt(form.eggs_per_package) || 0;
      if (ppb && epp) return `1 caixa = ${ppb} embalagens × ${epp} ovos = ${ppb * epp} ovos`;
      return 'c/12 → 20 emb/cx | c/20 → 10 emb/cx';
    }
    if (form.product_type === 'granel') return '1 caixa = 12 cartelas × 30 ovos = 360 ovos';
    return '';
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-800">Produtos</h2>
        <button className="btn btn-primary" onClick={openNew}>+ Novo Produto</button>
      </div>

      {/* Tipos de produtos */}
      <div className="grid grid-cols-3 gap-3">
        {Object.entries(TYPE_CFG).map(([key, cfg]) => (
          <div key={key} className="card p-4">
            <span className={`badge ${cfg.badge} mb-2`}>{cfg.label}</span>
            <p className="text-xs text-gray-500 mt-1">{cfg.desc}</p>
            <p className="text-lg font-bold text-gray-700 mt-1">{list.filter(p => p.product_type === key).length} produto{list.filter(p => p.product_type === key).length !== 1 ? 's' : ''}</p>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="p-4 border-b border-gray-100 flex gap-3">
          <input className="input flex-1 max-w-xs" placeholder="Buscar produto..."
            value={search} onChange={e => setSearch(e.target.value)} />
          <select className="input w-40" value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
            <option value="">Todos</option>
            <option value="granel">Granel</option>
            <option value="embalado">Embalado</option>
            <option value="codorna">Codorna</option>
          </select>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-32 text-gray-400 gap-2">
            <div className="w-4 h-4 border-2 border-gray-200 border-t-brand-500 rounded-full animate-spin" /> Carregando...
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-32 text-gray-400">
            <p className="font-medium text-gray-500">Nenhum produto encontrado</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table-auto w-full">
              <thead>
                <tr>
                  <th>Produto</th><th>Tipo</th><th>Unidade</th>
                  <th className="text-center">Emb/Cx</th><th className="text-center">Ovos/Emb</th>
                  <th className="text-right">P. Compra</th><th className="text-right">P. Venda</th>
                  <th>Fornecedor</th><th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(p => (
                  <tr key={p.id}>
                    <td className="font-semibold text-gray-800">{p.name}</td>
                    <td><span className={`badge ${TYPE_CFG[p.product_type]?.badge}`}>{TYPE_CFG[p.product_type]?.label}</span></td>
                    <td className="text-gray-500">{p.unit}</td>
                    <td className="text-center text-gray-600">{p.packages_per_box || '—'}</td>
                    <td className="text-center text-gray-600">{p.eggs_per_package || '—'}</td>
                    <td className="text-right currency">{fmt(p.purchase_price)}</td>
                    <td className="text-right font-semibold currency">{fmt(p.sale_price)}</td>
                    <td className="text-gray-500">{p.supplier_name || '—'}</td>
                    <td>
                      <div className="flex gap-1">
                        <button className="btn btn-ghost btn-sm" onClick={() => openEdit(p)}>✏️</button>
                        <button className="btn btn-ghost btn-sm" onClick={() => remove(p.id)}>🗑️</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && close()}>
          <div className="modal">
            <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-gray-100">
              <h3 className="font-semibold text-gray-800">{editing ? 'Editar' : 'Novo'} Produto</h3>
              <button className="btn btn-ghost btn-sm" onClick={close}>✕</button>
            </div>
            <form onSubmit={save} className="p-6 space-y-4">
              {error && <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-2">{error}</div>}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Nome *</label>
                  <input className="input" required value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })} />
                </div>
                <div>
                  <label className="label">Tipo *</label>
                  <select className="input" value={form.product_type}
                    onChange={e => setForm({ ...form, product_type: e.target.value, packages_per_box: '', eggs_per_package: '' })}>
                    <option value="granel">🥚 Granel (JB / EB / AB)</option>
                    <option value="embalado">📦 Embalado (PVC)</option>
                    <option value="codorna">🐦 Ovos de Codorna</option>
                  </select>
                </div>
              </div>

              {/* Dica contextual */}
              {getPackagingHint() && (
                <div className="bg-blue-50 border border-blue-200 text-blue-700 text-xs rounded-lg px-3 py-2">
                  ℹ️ {getPackagingHint()}
                </div>
              )}

              {form.product_type === 'embalado' && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Embalagens por Caixa</label>
                    <input className="input" type="number" min="1" placeholder="20 (c/12) ou 10 (c/20)"
                      value={form.packages_per_box}
                      onChange={e => setForm({ ...form, packages_per_box: e.target.value })} />
                  </div>
                  <div>
                    <label className="label">Ovos por Embalagem</label>
                    <input className="input" type="number" min="1" placeholder="12 ou 20"
                      value={form.eggs_per_package}
                      onChange={e => setForm({ ...form, eggs_per_package: e.target.value })} />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Preço de Compra (R$)</label>
                  <input className="input" type="number" step="0.01" min="0"
                    value={form.purchase_price}
                    onChange={e => setForm({ ...form, purchase_price: e.target.value })} />
                </div>
                <div>
                  <label className="label">Preço de Venda (R$)</label>
                  <input className="input" type="number" step="0.01" min="0"
                    value={form.sale_price}
                    onChange={e => setForm({ ...form, sale_price: e.target.value })} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Unidade</label>
                  <select className="input" value={form.unit}
                    onChange={e => setForm({ ...form, unit: e.target.value })}>
                    <option value="caixa">Caixa</option>
                    <option value="embalagem">Embalagem</option>
                    <option value="unidade">Unidade</option>
                  </select>
                </div>
                <div>
                  <label className="label">Fornecedor</label>
                  <select className="input" value={form.supplier_id}
                    onChange={e => setForm({ ...form, supplier_id: e.target.value })}>
                    <option value="">Nenhum</option>
                    {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" className="btn btn-secondary" onClick={close}>Cancelar</button>
                <button type="submit" className="btn btn-primary">Salvar</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
