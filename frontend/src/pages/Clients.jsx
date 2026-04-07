import { useEffect, useState } from 'react';
import { clientsAPI } from '../services/api';

const fmt  = v => parseFloat(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const EMPTY = { name: '', phone: '', address: '', credit_limit: '0', notes: '' };

export default function Clients() {
  const [list,    setList]    = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal,   setModal]   = useState(false);
  const [form,    setForm]    = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [error,   setError]   = useState('');
  const [search,  setSearch]  = useState('');

  const load = () => {
    setLoading(true);
    clientsAPI.getAll().then(r => setList(r.data)).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const openNew  = () => { setForm(EMPTY); setEditing(null); setError(''); setModal(true); };
  const openEdit = (c) => { setForm({ ...c, credit_limit: c.credit_limit || '0' }); setEditing(c.id); setError(''); setModal(true); };
  const close    = () => setModal(false);

  const save = async (e) => {
    e.preventDefault(); setError('');
    try {
      editing ? await clientsAPI.update(editing, form) : await clientsAPI.create(form);
      load(); close();
    } catch (err) { setError(err.message); }
  };

  const remove = async (id) => {
    if (!confirm('Desativar este cliente?')) return;
    await clientsAPI.remove(id); load();
  };

  const filtered = list.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    (c.phone || '').includes(search)
  );

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-800">Clientes</h2>
        <button className="btn btn-primary" onClick={openNew}>+ Novo Cliente</button>
      </div>

      <div className="card">
        <div className="p-4 border-b border-gray-100">
          <input className="input max-w-xs" placeholder="Buscar por nome ou telefone..."
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-32 text-gray-400 gap-2">
            <div className="w-4 h-4 border-2 border-gray-200 border-t-brand-500 rounded-full animate-spin" /> Carregando...
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-32 text-gray-400">
            <p className="font-medium text-gray-500">Nenhum cliente encontrado</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table-auto w-full">
              <thead>
                <tr><th>Nome</th><th>Telefone</th><th>Endereço</th><th className="text-right">Limite</th><th className="text-right">Saldo Devedor</th><th></th></tr>
              </thead>
              <tbody>
                {filtered.map(c => (
                  <tr key={c.id}>
                    <td className="font-semibold text-gray-800">{c.name}</td>
                    <td className="text-gray-600">{c.phone || '—'}</td>
                    <td className="text-gray-500 max-w-xs truncate">{c.address || '—'}</td>
                    <td className="text-right currency">{fmt(c.credit_limit)}</td>
                    <td className="text-right font-semibold currency">
                      <span className={parseFloat(c.current_balance) > 0 ? 'text-red-500' : 'text-gray-400'}>
                        {fmt(c.current_balance)}
                      </span>
                    </td>
                    <td>
                      <div className="flex gap-1">
                        <button className="btn btn-ghost btn-sm" onClick={() => openEdit(c)}>✏️</button>
                        <button className="btn btn-ghost btn-sm" onClick={() => remove(c.id)}>🗑️</button>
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
              <h3 className="font-semibold text-gray-800">{editing ? 'Editar' : 'Novo'} Cliente</h3>
              <button className="btn btn-ghost btn-sm" onClick={close}>✕</button>
            </div>
            <form onSubmit={save} className="p-6 space-y-4">
              {error && <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-2">{error}</div>}
              <div>
                <label className="label">Nome *</label>
                <input className="input" required value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Telefone</label>
                  <input className="input" value={form.phone || ''}
                    onChange={e => setForm({ ...form, phone: e.target.value })} />
                </div>
                <div>
                  <label className="label">Limite de Crédito (R$)</label>
                  <input className="input" type="number" step="0.01" min="0"
                    value={form.credit_limit}
                    onChange={e => setForm({ ...form, credit_limit: e.target.value })} />
                </div>
              </div>
              <div>
                <label className="label">Endereço</label>
                <input className="input" value={form.address || ''}
                  onChange={e => setForm({ ...form, address: e.target.value })} />
              </div>
              <div>
                <label className="label">Observações</label>
                <textarea className="input resize-none" rows={2} value={form.notes || ''}
                  onChange={e => setForm({ ...form, notes: e.target.value })} />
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
