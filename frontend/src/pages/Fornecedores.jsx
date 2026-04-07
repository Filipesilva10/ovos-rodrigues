import { useState, useEffect } from 'react'
import Modal from '../components/Modal'
import { getFornecedores, createFornecedor, updateFornecedor, deleteFornecedor } from '../services/api'

const emptyForm = { nome: '', telefone: '', cidade: '', observacoes: '' }

export default function Fornecedores() {
  const [lista, setLista] = useState([])
  const [loading, setLoading] = useState(true)
  const [msg, setMsg] = useState({ text: '', type: '' })
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editItem, setEditItem] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [submitting, setSubmitting] = useState(false)

  const load = async () => {
    try {
      setLoading(true)
      const r = await getFornecedores()
      setLista(r.data)
    } catch (e) {
      showMsg(e.message, 'danger')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const showMsg = (text, type = 'success') => {
    setMsg({ text, type })
    setTimeout(() => setMsg({ text: '', type: '' }), 3500)
  }

  const openCreate = () => {
    setEditItem(null)
    setForm(emptyForm)
    setModalOpen(true)
  }

  const openEdit = (item) => {
    setEditItem(item)
    setForm({ nome: item.nome, telefone: item.telefone || '', cidade: item.cidade || '', observacoes: item.observacoes || '' })
    setModalOpen(true)
  }

  const handleDelete = async (id, nome) => {
    if (!window.confirm(`Remover fornecedor "${nome}"?`)) return
    try {
      await deleteFornecedor(id)
      showMsg('Fornecedor removido com sucesso')
      load()
    } catch (e) {
      showMsg(e.message, 'danger')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      if (editItem) {
        await updateFornecedor(editItem.id, form)
        showMsg('Fornecedor atualizado!')
      } else {
        await createFornecedor(form)
        showMsg('Fornecedor criado!')
      }
      setModalOpen(false)
      load()
    } catch (e) {
      showMsg(e.message, 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const filtered = lista.filter(f => f.nome.toLowerCase().includes(search.toLowerCase()))

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Fornecedores</h2>
          <p>{lista.length} fornecedor(es) cadastrado(s)</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>+ Novo Fornecedor</button>
      </div>

      {msg.text && <div className={'alert alert-' + msg.type}>{msg.text}</div>}

      <div className="search-bar">
        <input
          className="form-control"
          placeholder="Buscar por nome..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      <div className="card">
        {loading ? (
          <div className="spinner"><div className="spinner-inner" /></div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>Telefone</th>
                  <th>Cidade</th>
                  <th>Observacoes</th>
                  <th>Acoes</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={5}>
                      <div className="empty-state"><p>Nenhum fornecedor encontrado</p></div>
                    </td>
                  </tr>
                ) : filtered.map(f => (
                  <tr key={f.id}>
                    <td><strong>{f.nome}</strong></td>
                    <td>{f.telefone || <span style={{ color: 'var(--text-muted)' }}>—</span>}</td>
                    <td>{f.cidade || <span style={{ color: 'var(--text-muted)' }}>—</span>}</td>
                    <td style={{ maxWidth: 200 }}>{f.observacoes || <span style={{ color: 'var(--text-muted)' }}>—</span>}</td>
                    <td>
                      <div className="btn-group">
                        <button className="btn btn-secondary btn-sm" onClick={() => openEdit(f)}>Editar</button>
                        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(f.id, f.nome)}>Remover</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editItem ? 'Editar Fornecedor' : 'Novo Fornecedor'}
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancelar</button>
            <button className="btn btn-primary" form="form-fornecedor" type="submit" disabled={submitting}>
              {submitting ? 'Salvando...' : 'Salvar'}
            </button>
          </>
        }
      >
        <form id="form-fornecedor" onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Nome <span style={{ color: 'red' }}>*</span></label>
              <input
                className="form-control"
                required
                value={form.nome}
                onChange={e => setForm({ ...form, nome: e.target.value })}
                placeholder="Nome do fornecedor"
              />
            </div>
            <div className="form-grid form-grid-2">
              <div className="form-group">
                <label className="form-label">Telefone</label>
                <input
                  className="form-control"
                  value={form.telefone}
                  onChange={e => setForm({ ...form, telefone: e.target.value })}
                  placeholder="(00) 00000-0000"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Cidade</label>
                <input
                  className="form-control"
                  value={form.cidade}
                  onChange={e => setForm({ ...form, cidade: e.target.value })}
                  placeholder="Cidade"
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Observacoes</label>
              <textarea
                className="form-control"
                value={form.observacoes}
                onChange={e => setForm({ ...form, observacoes: e.target.value })}
                placeholder="Informacoes adicionais..."
              />
            </div>
          </div>
        </form>
      </Modal>
    </div>
  )
}
