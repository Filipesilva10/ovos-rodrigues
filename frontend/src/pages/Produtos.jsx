import { useState, useEffect } from 'react'
import Modal from '../components/Modal'
import { getProdutos, getFornecedores, createProduto, updateProduto, deleteProduto } from '../services/api'

const fmtBRL = (v) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0)
const TIPO_LABEL = { granel: 'Granel', embalado: 'Embalado', codorna: 'Codorna' }
const TIPO_BADGE = { granel: 'badge-info', embalado: 'badge-success', codorna: 'badge-warning' }

const emptyForm = {
  nome: '', tipo: 'granel', precoCompra: '', precoVenda: '',
  fornecedorId: '', unidade: 'caixa', ovosPorUnidade: '',
  embalagensPerCaixa: '', estoqueMinimo: '5'
}

export default function Produtos() {
  const [produtos, setProdutos] = useState([])
  const [fornecedores, setFornecedores] = useState([])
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
      const [p, f] = await Promise.all([getProdutos(), getFornecedores()])
      setProdutos(p.data)
      setFornecedores(f.data)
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

  const openEdit = (p) => {
    setEditItem(p)
    setForm({
      nome: p.nome, tipo: p.tipo,
      precoCompra: p.precoCompra, precoVenda: p.precoVenda,
      fornecedorId: p.fornecedorId || '',
      unidade: p.unidade || 'caixa',
      ovosPorUnidade: p.ovosPorUnidade || '',
      embalagensPerCaixa: p.embalagensPerCaixa || '',
      estoqueMinimo: p.estoqueMinimo || '5'
    })
    setModalOpen(true)
  }

  const handleDelete = async (id, nome) => {
    if (!window.confirm(`Remover produto "${nome}"?`)) return
    try {
      await deleteProduto(id)
      showMsg('Produto removido')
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
        await updateProduto(editItem.id, form)
        showMsg('Produto atualizado!')
      } else {
        await createProduto(form)
        showMsg('Produto criado!')
      }
      setModalOpen(false)
      load()
    } catch (e) {
      showMsg(e.message, 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const filtered = produtos.filter(p => p.nome.toLowerCase().includes(search.toLowerCase()))

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Produtos</h2>
          <p>{produtos.length} produto(s) cadastrado(s)</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>+ Novo Produto</button>
      </div>

      {msg.text && <div className={'alert alert-' + msg.type}>{msg.text}</div>}

      <div className="search-bar">
        <input
          className="form-control"
          placeholder="Buscar produto..."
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
                  <th>Produto</th>
                  <th>Tipo</th>
                  <th>Fornecedor</th>
                  <th>Preco Compra</th>
                  <th>Preco Venda</th>
                  <th>Novo</th>
                  <th>Antigo</th>
                  <th>Balcao</th>
                  <th>Acoes</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={9}>
                      <div className="empty-state"><p>Nenhum produto encontrado</p></div>
                    </td>
                  </tr>
                ) : filtered.map(p => (
                  <tr key={p.id}>
                    <td>
                      <strong>{p.nome}</strong>
                      {p.ovosPorUnidade && (
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{p.ovosPorUnidade} ovos/{p.unidade}</div>
                      )}
                    </td>
                    <td><span className={'badge ' + TIPO_BADGE[p.tipo]}>{TIPO_LABEL[p.tipo]}</span></td>
                    <td>{p.fornecedor?.nome || <span style={{ color: 'var(--text-muted)' }}>—</span>}</td>
                    <td>{fmtBRL(p.precoCompra)}</td>
                    <td><strong>{fmtBRL(p.precoVenda)}</strong></td>
                    <td style={{ color: 'var(--primary)', fontWeight: 600 }}>
                      {p.estoque ? Number(p.estoque.estoqueNovo) : 0}
                    </td>
                    <td style={{ color: 'var(--warning)', fontWeight: 600 }}>
                      {p.estoque ? Number(p.estoque.estoqueAntigo) : 0}
                    </td>
                    <td style={{ color: 'var(--success)', fontWeight: 600 }}>
                      {p.estoque ? Number(p.estoque.estoqueBalcao) : 0}
                    </td>
                    <td>
                      <div className="btn-group">
                        <button className="btn btn-secondary btn-sm" onClick={() => openEdit(p)}>Editar</button>
                        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(p.id, p.nome)}>Remover</button>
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
        title={editItem ? 'Editar Produto' : 'Novo Produto'}
        size="lg"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancelar</button>
            <button className="btn btn-primary" form="form-produto" type="submit" disabled={submitting}>
              {submitting ? 'Salvando...' : 'Salvar'}
            </button>
          </>
        }
      >
        <form id="form-produto" onSubmit={handleSubmit}>
          <div className="form-grid form-grid-2">
            <div className="form-group" style={{ gridColumn: '1/-1' }}>
              <label className="form-label">Nome <span style={{ color: 'red' }}>*</span></label>
              <input className="form-control" required value={form.nome}
                onChange={e => setForm({ ...form, nome: e.target.value })} placeholder="Ex: JB, PVC-B c/12" />
            </div>
            <div className="form-group">
              <label className="form-label">Tipo <span style={{ color: 'red' }}>*</span></label>
              <select className="form-control" value={form.tipo} onChange={e => setForm({ ...form, tipo: e.target.value })}>
                <option value="granel">Granel (Caixa)</option>
                <option value="embalado">Embalado (PVC)</option>
                <option value="codorna">Ovos de Codorna</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Unidade de Venda</label>
              <select className="form-control" value={form.unidade} onChange={e => setForm({ ...form, unidade: e.target.value })}>
                <option value="caixa">Caixa</option>
                <option value="embalagem">Embalagem</option>
                <option value="bandeja">Bandeja</option>
                <option value="unidade">Unidade</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Preco de Compra (R$) <span style={{ color: 'red' }}>*</span></label>
              <input className="form-control" type="number" step="0.01" min="0" required
                value={form.precoCompra} onChange={e => setForm({ ...form, precoCompra: e.target.value })} placeholder="0.00" />
            </div>
            <div className="form-group">
              <label className="form-label">Preco de Venda (R$) <span style={{ color: 'red' }}>*</span></label>
              <input className="form-control" type="number" step="0.01" min="0" required
                value={form.precoVenda} onChange={e => setForm({ ...form, precoVenda: e.target.value })} placeholder="0.00" />
            </div>
            <div className="form-group">
              <label className="form-label">Fornecedor</label>
              <select className="form-control" value={form.fornecedorId} onChange={e => setForm({ ...form, fornecedorId: e.target.value })}>
                <option value="">— Selecione —</option>
                {fornecedores.map(f => <option key={f.id} value={f.id}>{f.nome}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Estoque Minimo</label>
              <input className="form-control" type="number" min="0"
                value={form.estoqueMinimo} onChange={e => setForm({ ...form, estoqueMinimo: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Ovos por Unidade</label>
              <input className="form-control" type="number" min="0"
                value={form.ovosPorUnidade} onChange={e => setForm({ ...form, ovosPorUnidade: e.target.value })}
                placeholder="Ex: 360 para caixas granel" />
            </div>
            {form.tipo === 'embalado' && (
              <div className="form-group">
                <label className="form-label">Embalagens por Caixa</label>
                <input className="form-control" type="number" min="0"
                  value={form.embalagensPerCaixa} onChange={e => setForm({ ...form, embalagensPerCaixa: e.target.value })}
                  placeholder="Ex: 20 (c/12) ou 10 (c/20)" />
              </div>
            )}
          </div>
        </form>
      </Modal>
    </div>
  )
}
