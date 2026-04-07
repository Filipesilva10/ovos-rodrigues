import { useEffect, useState } from 'react';
import { suppliersAPI } from '../services/api';

const EMPTY = { name: '', phone: '', city: '', notes: '' };

export default function Suppliers() {
  const [list,    setList]    = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal,   setModal]   = useState(false);
  const [form,    setForm]    = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [error,   setError]   = useState('');
  const [search,  setSearch]  = useState('');

  const load = () => {
    setLoading(true);
    suppliersAPI.getAll().then(r => setList(r.data)).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const openNew  = () => { setForm(EMPTY);  setEditing(null); setError(''); setModal(true); };
  const openEdit = (s) => { setForm({ ...s }); setEditing(s.id);  setError(''); setModal(true); };
  const close    = () => setModal(false);

  const save = async (e) => {
    e.preventDefault(); setError('');
    try {
      editing ? await suppliersAPI.update(editing, form) : await suppliersAPI.create(form);
      load(); close();
    } catch (err) { setError(err.message); }
  };

  const remove = async (id) => {
    if (!confirm('Desativar este fornecedor?')) return;
    await suppliersAPI.remove(id); load();
  };

  const filtered = list.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    (s.city || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-800">Fornecedores</h2>
        <button className="btn btn-primary" onClick={openNew}>+ Novo Fornecedor</button>
      </div>

      <div className="card">
        <div className="p-4 border-b border-gray-100">
          <input className="input max-w-xs" placeholder="Buscar fornecedor..."
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-32 text-gray-400 gap-2">
            <div className="w-4 h-4 border-2 border-gray-200 border-t-brand-500 rounded-full animate-spin" />
            Carregando...
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-32 text-gray-400">
            <p className="font-medium text-gray-500">Nenhum fornecedor encontrado</p>
            <p className="text-xs mt-1">Clique em "Novo Fornecedor" para adicionar</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table-auto w-full">
              <thead><tr><th>Nome</th><th>Telefone</th><th>Cidade</th><th>Observações</th><th></th></tr></thead>
              <tbody>
                {filtered.map(s => (
                  <tr key={s.id}>
                    <td className="font-semibold text-gray-800">{s.name}</td>
                    <td className="text-gray-600">{s.phone || <span className="text-gray-300">—</span>}</td>
                    <td className="text-gray-600">{s.city  || <span className="text-gray-300">—</span>}</td>
                    <td className="text-gray-500 max-w-xs truncate">{s.notes || <span className="text-gray-300">—</span>}</td>
                    <td>
                      <div className="flex gap-1">
                        <button className="btn btn-ghost btn-sm" onClick={() => openEdit(s)}>✏️</button>
                        <button className="btn btn-ghost btn-sm" onClick={() => remove(s.id)}>🗑️</button>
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
              <h3 className="font-semibold text-gray-800">{editing ? 'Editar' : 'Novo'} Fornecedor</h3>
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
                  <label className="label">Cidade</label>
                  <input className="input" value={form.city || ''}
                    onChange={e => setForm({ ...form, city: e.target.value })} />
                </div>
              </div>
              <div>
                <label className="label">Observações</label>
                <textarea className="input resize-none" rows={3} value={form.notes || ''}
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
