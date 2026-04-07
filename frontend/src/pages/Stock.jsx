import { useEffect, useState } from 'react';
import { stockAPI, productsAPI, suppliersAPI } from '../services/api';

const fmt  = v => parseFloat(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const fmtN = v => parseFloat(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 3 });
const today = () => new Date().toISOString().slice(0, 10);

const DEST_LABEL = { new: '🆕 Estoque Novo', old: '📦 Estoque Antigo', counter: '🏪 Balcão' };
const TABS = [
  ['stock',   '📦 Estoque Atual'],
  ['entry',   '📥 Entrada'],
  ['move',    '🔄 Movimentar'],
  ['history', '📋 Histórico'],
];

export default function Stock() {
  const [stock,     setStock]     = useState([]);
  const [products,  setProducts]  = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [entries,   setEntries]   = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [tab,       setTab]       = useState('stock');
  const [toast,     setToast]     = useState({ msg: '', type: '' });

  const [entryForm, setEntryForm] = useState({
    supplier_id: '', product_id: '', quantity: '', unit: 'caixa',
    purchase_price: '', entry_date: today(), destination: 'new', notes: '',
  });
  const [moveForm, setMoveForm] = useState({
    product_id: '', from_location: 'new', to_location: 'counter', quantity: '', notes: '',
  });

  const load = () => {
    setLoading(true);
    Promise.all([stockAPI.getAll(), productsAPI.getAll(), suppliersAPI.getAll(), stockAPI.getEntries({})])
      .then(([s, p, sup, e]) => { setStock(s.data); setProducts(p.data); setSuppliers(sup.data); setEntries(e.data); })
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const notify = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast({ msg: '', type: '' }), 3500);
  };

  const submitEntry = async (e) => {
    e.preventDefault();
    try {
      await stockAPI.addEntry(entryForm);
      notify('Entrada registrada com sucesso!');
      setEntryForm({ supplier_id: '', product_id: '', quantity: '', unit: 'caixa',
                     purchase_price: '', entry_date: today(), destination: 'new', notes: '' });
      load();
    } catch (err) { notify(err.message, 'error'); }
  };

  const submitMove = async (e) => {
    e.preventDefault();
    try {
      await stockAPI.moveStock(moveForm);
      notify('Movimentação realizada!');
      setMoveForm({ product_id: '', from_location: 'new', to_location: 'counter', quantity: '', notes: '' });
      load();
    } catch (err) { notify(err.message, 'error'); }
  };

  const totalEntryValue = () => {
    if (entryForm.quantity && entryForm.purchase_price)
      return fmt(parseFloat(entryForm.quantity) * parseFloat(entryForm.purchase_price));
    return null;
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-800">Controle de Estoque</h2>
      </div>

      {/* Toast */}
      {toast.msg && (
        <div className={`rounded-xl px-4 py-3 text-sm border ${
          toast.type === 'error'
            ? 'bg-red-50 border-red-200 text-red-700'
            : 'bg-green-50 border-green-200 text-green-700'
        }`}>{toast.msg}</div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 border-b border-gray-200">
        {TABS.map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)}
            className={`px-4 py-2.5 text-sm font-medium rounded-t-lg border-b-2 -mb-px transition-colors ${
              tab === key
                ? 'border-brand-500 text-brand-600 bg-brand-50'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
            }`}>
            {label}
          </button>
        ))}
      </div>

      {/* ── Tab: Estoque Atual ── */}
      {tab === 'stock' && (
        <div className="card">
          {loading ? (
            <div className="flex items-center justify-center h-32 text-gray-400 gap-2">
              <div className="w-4 h-4 border-2 border-gray-200 border-t-brand-500 rounded-full animate-spin" /> Carregando...
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="table-auto w-full">
                <thead>
                  <tr>
                    <th>Produto</th><th>Tipo</th><th>Informações</th>
                    <th className="text-center">🆕 Novo</th>
                    <th className="text-center">📦 Antigo</th>
                    <th className="text-center">🏪 Balcão</th>
                    <th className="text-center">Total</th>
                    <th className="text-right">P. Compra</th>
                    <th className="text-right">P. Venda</th>
                  </tr>
                </thead>
                <tbody>
                  {stock.map(p => {
                    const total = parseFloat(p.qty_total);
                    const ovosInfo = p.product_type === 'embalado' && p.packages_per_box
                      ? `${p.packages_per_box} emb × ${p.eggs_per_package} ovos`
                      : p.product_type === 'granel' ? '360 ovos/cx' : '—';
                    return (
                      <tr key={p.id}>
                        <td className="font-semibold text-gray-800">{p.name}</td>
                        <td className="text-gray-500 text-xs">{p.product_type}</td>
                        <td className="text-xs text-gray-400">{ovosInfo}</td>
                        <td className="text-center"><span className="chip-new">{fmtN(p.qty_new)}</span></td>
                        <td className="text-center"><span className="chip-old">{fmtN(p.qty_old)}</span></td>
                        <td className="text-center"><span className="chip-counter">{fmtN(p.qty_counter)}</span></td>
                        <td className="text-center">
                          <span className={`font-bold ${total < 5 ? 'text-red-500' : 'text-gray-700'}`}>{fmtN(total)}</span>
                          {total < 5 && <span className="badge badge-danger ml-1 text-xs">BAIXO</span>}
                        </td>
                        <td className="text-right currency">{fmt(p.purchase_price)}</td>
                        <td className="text-right font-semibold currency">{fmt(p.sale_price)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ── Tab: Entrada ── */}
      {tab === 'entry' && (
        <div className="card p-6 max-w-2xl">
          <h3 className="font-semibold text-gray-800 mb-5">📥 Registrar Entrada de Estoque</h3>
          <form onSubmit={submitEntry} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Fornecedor</label>
                <select className="input" value={entryForm.supplier_id}
                  onChange={e => setEntryForm({ ...entryForm, supplier_id: e.target.value })}>
                  <option value="">Selecione...</option>
                  {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Produto *</label>
                <select className="input" required value={entryForm.product_id}
                  onChange={e => setEntryForm({ ...entryForm, product_id: e.target.value })}>
                  <option value="">Selecione...</option>
                  {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="label">Quantidade *</label>
                <input className="input" type="number" step="0.5" min="0.5" required
                  value={entryForm.quantity}
                  onChange={e => setEntryForm({ ...entryForm, quantity: e.target.value })} />
              </div>
              <div>
                <label className="label">Unidade</label>
                <select className="input" value={entryForm.unit}
                  onChange={e => setEntryForm({ ...entryForm, unit: e.target.value })}>
                  <option value="caixa">Caixa</option>
                  <option value="embalagem">Embalagem</option>
                  <option value="unidade">Unidade</option>
                </select>
              </div>
              <div>
                <label className="label">Destino</label>
                <select className="input" value={entryForm.destination}
                  onChange={e => setEntryForm({ ...entryForm, destination: e.target.value })}>
                  <option value="new">Estoque Novo</option>
                  <option value="old">Estoque Antigo</option>
                  <option value="counter">Balcão</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Preço de Compra (R$ / unidade)</label>
                <input className="input" type="number" step="0.01" min="0"
                  value={entryForm.purchase_price}
                  onChange={e => setEntryForm({ ...entryForm, purchase_price: e.target.value })} />
              </div>
              <div>
                <label className="label">Data da Entrada</label>
                <input className="input" type="date" value={entryForm.entry_date}
                  onChange={e => setEntryForm({ ...entryForm, entry_date: e.target.value })} />
              </div>
            </div>
            <div>
              <label className="label">Observações</label>
              <input className="input" value={entryForm.notes}
                onChange={e => setEntryForm({ ...entryForm, notes: e.target.value })} />
            </div>
            {totalEntryValue() && (
              <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 text-sm rounded-lg px-3 py-2">
                💰 Total da compra: <strong>{totalEntryValue()}</strong> — uma conta a pagar será gerada.
              </div>
            )}
            <div className="flex justify-end">
              <button type="submit" className="btn btn-primary">Registrar Entrada</button>
            </div>
          </form>
        </div>
      )}

      {/* ── Tab: Movimentar ── */}
      {tab === 'move' && (
        <div className="card p-6 max-w-lg">
          <h3 className="font-semibold text-gray-800 mb-5">🔄 Movimentar Estoque</h3>
          <form onSubmit={submitMove} className="space-y-4">
            <div>
              <label className="label">Produto *</label>
              <select className="input" required value={moveForm.product_id}
                onChange={e => setMoveForm({ ...moveForm, product_id: e.target.value })}>
                <option value="">Selecione...</option>
                {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">De</label>
                <select className="input" value={moveForm.from_location}
                  onChange={e => setMoveForm({ ...moveForm, from_location: e.target.value })}>
                  <option value="new">Estoque Novo</option>
                  <option value="old">Estoque Antigo</option>
                  <option value="counter">Balcão</option>
                </select>
              </div>
              <div>
                <label className="label">Para</label>
                <select className="input" value={moveForm.to_location}
                  onChange={e => setMoveForm({ ...moveForm, to_location: e.target.value })}>
                  <option value="new">Estoque Novo</option>
                  <option value="old">Estoque Antigo</option>
                  <option value="counter">Balcão</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Quantidade *</label>
                <input className="input" type="number" step="0.5" min="0.1" required
                  value={moveForm.quantity}
                  onChange={e => setMoveForm({ ...moveForm, quantity: e.target.value })} />
              </div>
              <div>
                <label className="label">Motivo</label>
                <input className="input" value={moveForm.notes}
                  onChange={e => setMoveForm({ ...moveForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="flex justify-end">
              <button type="submit" className="btn btn-primary">Movimentar</button>
            </div>
          </form>
        </div>
      )}

      {/* ── Tab: Histórico ── */}
      {tab === 'history' && (
        <div className="card">
          <div className="px-5 py-4 border-b border-gray-100 font-semibold text-gray-700 text-sm">
            📋 Histórico de Entradas
          </div>
          {entries.length === 0 ? (
            <div className="flex items-center justify-center h-32 text-gray-400">Nenhuma entrada registrada</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="table-auto w-full">
                <thead>
                  <tr>
                    <th>Data</th><th>Produto</th><th>Fornecedor</th>
                    <th className="text-center">Qtd</th><th>Un</th><th>Destino</th>
                    <th className="text-right">P.Unit</th><th className="text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map(e => (
                    <tr key={e.id}>
                      <td className="text-gray-500">{new Date(e.entry_date).toLocaleDateString('pt-BR')}</td>
                      <td className="font-semibold">{e.product_name}</td>
                      <td className="text-gray-600">{e.supplier_name || '—'}</td>
                      <td className="text-center">{fmtN(e.quantity)}</td>
                      <td className="text-gray-500">{e.unit}</td>
                      <td><span className="badge badge-info text-xs">{DEST_LABEL[e.destination]}</span></td>
                      <td className="text-right currency">{fmt(e.purchase_price)}</td>
                      <td className="text-right font-semibold currency">{fmt(e.total_value)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
