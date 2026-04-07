import { useState, useEffect } from 'react'
import Modal from '../components/Modal'
import { getClientes, createCliente, updateCliente, deleteCliente } from '../services/api'

const emptyForm = { nome: '', telefone: '', endereco: '', limiteCredito: '', observacoes: '' }
const fmtBRL = (v) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0)

export default function Clientes() {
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
      const r = await getClientes()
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
    setForm({
      nome: item.nome,
      telefone: item.telefone || '',
      endereco: item.endereco || '',
      limiteCredito: item.limiteCredito || '',
      observacoes: item.observacoes || ''
    })
    setModalOpen(true)
  }

  const handleDelete = async (id, nome) => {
    if (!window.confirm(`Remover cliente "${nome}"?`)) return
    try {
      await deleteCliente(id)
      showMsg('Cliente removido com sucesso')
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
        await updateCliente(editItem.id, form)
        showMsg('Cliente atualizado!')
      } else {
        await createCliente(form)
        showMsg('Cliente criado!')
      }
      setModalOpen(false)
      load()
    } catch (e) {
      showMsg(e.message, 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const filtered = lista.filter(c => c.nome.toLowerCase().includes(search.toLowerCase()))

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Clientes</h2>
          <p>{lista.length} cliente(s) cadastrado(s)</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>+ Novo Cliente</button>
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
                  <th>Endereco</th>
                  <th>Limite de Credito</th>
                  <th>Acoes</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={5}>
                      <div className="empty-state"><p>Nenhum cliente encontrado</p></div>
                    </td>
                  </tr>
                ) : filtered.map(c => (
                  <tr key={c.id}>
                    <td><strong>{c.nome}</strong></td>
                    <td>{c.telefone || <span style={{ color: 'var(--text-muted)' }}>—</span>}</td>
                    <td>{c.endereco || <span style={{ color: 'var(--text-muted)' }}>—</span>}</td>
                    <td>
                      {Number(c.limiteCredito) > 0
                        ? <span className="badge badge-info">{fmtBRL(c.limiteCredito)}</span>
                        : <span style={{ color: 'var(--text-muted)' }}>—</span>
                      }
                    </td>
                    <td>
                      <div className="btn-group">
                        <button className="btn btn-secondary btn-sm" onClick={() => openEdit(c)}>Editar</button>
                        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(c.id, c.nome)}>Remover</button>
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
        title={editItem ? 'Editar Cliente' : 'Novo Cliente'}
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancelar</button>
            <button className="btn btn-primary" form="form-cliente" type="submit" disabled={submitting}>
              {submitting ? 'Salvando...' : 'Salvar'}
            </button>
          </>
        }
      >
        <form id="form-cliente" onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Nome <span style={{ color: 'red' }}>*</span></label>
              <input
                className="form-control"
                required
                value={form.nome}
                onChange={e => setForm({ ...form, nome: e.target.value })}
                placeholder="Nome do cliente"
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
                <label className="form-label">Limite de Credito (R$)</label>
                <input
                  className="form-control"
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.limiteCredito}
                  onChange={e => setForm({ ...form, limiteCredito: e.target.value })}
                  placeholder="0.00"
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Endereco</label>
              <input
                className="form-control"
                value={form.endereco}
                onChange={e => setForm({ ...form, endereco: e.target.value })}
                placeholder="Rua, numero, bairro..."
              />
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
