import { useEffect, useState } from 'react';
import { salesAPI, clientsAPI, productsAPI } from '../services/api';

const fmt  = v => parseFloat(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const today = () => new Date().toISOString().slice(0, 10);

const PAY_CFG = {
  dinheiro:       { label: 'Dinheiro',   badge: 'badge-success' },
  pix:            { label: 'PIX',        badge: 'badge-info' },
  fiado:          { label: 'Fiado',      badge: 'badge-warning' },
  cartao_debito:  { label: 'Débito',     badge: 'badge-gray' },
  cartao_credito: { label: 'Crédito',    badge: 'badge-gray' },
};
const EMPTY_ITEM = { product_id: '', quantity: '1', unit: 'caixa', unit_price: '0', stock_source: 'counter' };

export default function Sales() {
  const [sales,    setSales]    = useState([]);
  const [clients,  setClients]  = useState([]);
  const [products, setProducts] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [modal,    setModal]    = useState(false);
  const [error,    setError]    = useState('');
  const [toast,    setToast]    = useState('');
  const [form, setForm] = useState({
    client_id: '', sale_date: today(), payment_method: 'dinheiro',
    discount: '0', notes: '', items: [{ ...EMPTY_ITEM }],
  });

  const load = () => {
    setLoading(true);
    Promise.all([salesAPI.getAll({}), clientsAPI.getAll(), productsAPI.getAll()])
      .then(([s, c, p]) => { setSales(s.data); setClients(c.data); setProducts(p.data); })
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const openNew = () => {
    setForm({ client_id: '', sale_date: today(), payment_method: 'dinheiro',
              discount: '0', notes: '', items: [{ ...EMPTY_ITEM }] });
    setError(''); setModal(true);
  };

  const addItem    = () => setForm(f => ({ ...f, items: [...f.items, { ...EMPTY_ITEM }] }));
  const removeItem = (i) => setForm(f => ({ ...f, items: f.items.filter((_, idx) => idx !== i) }));

  const updateItem = (i, field, val) => {
    setForm(f => {
      const items = [...f.items];
      items[i] = { ...items[i], [field]: val };
      if (field === 'product_id') {
        const p = products.find(p => String(p.id) === String(val));
        if (p) { items[i].unit_price = p.sale_price; items[i].unit = p.unit; }
      }
      return { ...f, items };
    });
  };

  const subtotal = form.items.reduce((s, it) =>
    s + (parseFloat(it.quantity) || 0) * (parseFloat(it.unit_price) || 0), 0);
  const total = subtotal - (parseFloat(form.discount) || 0);

  const save = async (e) => {
    e.preventDefault(); setError('');
    if (form.items.some(it => !it.product_id)) return setError('Todos os itens precisam ter produto.');
    try {
      await salesAPI.create(form);
      setToast('Venda registrada!');
      setTimeout(() => setToast(''), 3000);
      load(); setModal(false);
    } catch (err) { setError(err.message); }
  };

  const cancel = async (id) => {
    if (!confirm('Cancelar esta venda? O estoque será estornado.')) return;
    try { await salesAPI.cancel(id); load(); }
    catch (err) { alert(err.message); }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-800">Vendas</h2>
        <button className="btn btn-primary" onClick={openNew}>+ Nova Venda</button>
      </div>

      {toast && (
        <div className="bg-green-50 border border-green-200 text-green-700 text-sm rounded-xl px-4 py-3">{toast}</div>
      )}

      <div className="card">
        {loading ? (
          <div className="flex items-center justify-center h-32 text-gray-400 gap-2">
            <div className="w-4 h-4 border-2 border-gray-200 border-t-brand-500 rounded-full animate-spin" /> Carregando...
          </div>
        ) : sales.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-32 text-gray-400">
            <p className="font-medium text-gray-500">Nenhuma venda registrada</p>
            <p className="text-xs mt-1">Clique em "Nova Venda" para começar</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table-auto w-full">
              <thead>
                <tr><th>#</th><th>Data</th><th>Cliente</th><th>Pagamento</th>
                    <th className="text-right">Desconto</th><th className="text-right">Total</th><th></th></tr>
              </thead>
              <tbody>
                {sales.map(s => (
                  <tr key={s.id}>
                    <td className="text-gray-400 font-mono">#{s.id}</td>
                    <td className="text-gray-600">{new Date(s.sale_date).toLocaleDateString('pt-BR')}</td>
                    <td className="font-medium">{s.client_name || <span className="text-gray-400">—</span>}</td>
                    <td>
                      <span className={`badge ${PAY_CFG[s.payment_method]?.badge || 'badge-gray'}`}>
                        {PAY_CFG[s.payment_method]?.label || s.payment_method}
                      </span>
                    </td>
                    <td className="text-right text-gray-500 currency">{fmt(s.discount)}</td>
                    <td className="text-right font-bold currency">{fmt(s.total_value)}</td>
                    <td>
                      <button className="btn btn-ghost btn-sm" onClick={() => cancel(s.id)} title="Cancelar">🗑️</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Nova Venda */}
      {modal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(false)}>
          <div className="modal modal-lg">
            <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-gray-100">
              <h3 className="font-semibold text-gray-800">🛒 Nova Venda</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setModal(false)}>✕</button>
            </div>

            <form onSubmit={save} className="p-6 space-y-5">
              {error && <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-2">{error}</div>}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Cliente</label>
                  <select className="input" value={form.client_id}
                    onChange={e => setForm({ ...form, client_id: e.target.value })}>
                    <option value="">Sem cliente / Balcão</option>
                    {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Data</label>
                  <input className="input" type="date" value={form.sale_date}
                    onChange={e => setForm({ ...form, sale_date: e.target.value })} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Forma de Pagamento</label>
                  <select className="input" value={form.payment_method}
                    onChange={e => setForm({ ...form, payment_method: e.target.value })}>
                    <option value="dinheiro">Dinheiro</option>
                    <option value="pix">PIX</option>
                    <option value="fiado">Fiado (gera conta a receber)</option>
                    <option value="cartao_debito">Cartão Débito</option>
                    <option value="cartao_credito">Cartão Crédito</option>
                  </select>
                </div>
                <div>
                  <label className="label">Desconto (R$)</label>
                  <input className="input" type="number" step="0.01" min="0"
                    value={form.discount}
                    onChange={e => setForm({ ...form, discount: e.target.value })} />
                </div>
              </div>

              {/* Itens */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="font-semibold text-gray-700 text-sm">Itens da Venda</span>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={addItem}>+ Adicionar Item</button>
                </div>

                <div className="border border-gray-200 rounded-xl overflow-hidden">
                  <table className="table-auto w-full">
                    <thead>
                      <tr>
                        <th>Produto</th><th>Qtd</th><th>Un</th>
                        <th>Origem</th><th className="text-right">P.Unit (R$)</th>
                        <th className="text-right">Subtotal</th><th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {form.items.map((item, i) => (
                        <tr key={i}>
                          <td className="min-w-[140px]">
                            <select className="input py-1.5" value={item.product_id}
                              onChange={e => updateItem(i, 'product_id', e.target.value)}>
                              <option value="">Selecione...</option>
                              {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                            </select>
                          </td>
                          <td className="w-20">
                            <input className="input py-1.5 w-full" type="number" step="0.5" min="0.5"
                              value={item.quantity}
                              onChange={e => updateItem(i, 'quantity', e.target.value)} />
                          </td>
                          <td className="w-24">
                            <select className="input py-1.5" value={item.unit}
                              onChange={e => updateItem(i, 'unit', e.target.value)}>
                              <option value="caixa">Caixa</option>
                              <option value="embalagem">Embalagem</option>
                              <option value="unidade">Unidade</option>
                              <option value="cartela">Cartela</option>
                            </select>
                          </td>
                          <td className="w-28">
                            <select className="input py-1.5" value={item.stock_source}
                              onChange={e => updateItem(i, 'stock_source', e.target.value)}>
                              <option value="counter">Balcão</option>
                              <option value="new">Novo</option>
                              <option value="old">Antigo</option>
                            </select>
                          </td>
                          <td className="w-28">
                            <input className="input py-1.5 text-right" type="number" step="0.01" min="0"
                              value={item.unit_price}
                              onChange={e => updateItem(i, 'unit_price', e.target.value)} />
                          </td>
                          <td className="text-right font-semibold currency whitespace-nowrap pr-4">
                            {fmt((parseFloat(item.quantity) || 0) * (parseFloat(item.unit_price) || 0))}
                          </td>
                          <td className="w-8">
                            {form.items.length > 1 && (
                              <button type="button" className="btn btn-ghost btn-sm text-red-400"
                                onClick={() => removeItem(i)}>✕</button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Total */}
                <div className="flex justify-end mt-4">
                  <div className="bg-gray-50 rounded-xl px-5 py-3 text-right border border-gray-100">
                    <p className="text-xs text-gray-500">Subtotal: {fmt(subtotal)}</p>
                    {parseFloat(form.discount) > 0 && (
                      <p className="text-xs text-red-500">Desconto: -{fmt(form.discount)}</p>
                    )}
                    <p className="text-2xl font-bold text-brand-500 currency">{fmt(total)}</p>
                  </div>
                </div>
              </div>

              {form.payment_method === 'fiado' && (
                <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 text-xs rounded-lg px-3 py-2">
                  ⚠️ Venda no fiado: uma conta a receber será criada automaticamente para o cliente.
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" className="btn btn-secondary" onClick={() => setModal(false)}>Cancelar</button>
                <button type="submit" className="btn btn-success">✓ Confirmar Venda</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
