import { useState, useEffect } from 'react'
import { getVendas, createVenda, pagarVenda, getClientes, getProdutos } from '../services/api'

const fmtBRL = (v) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0)
const fmtDate = (d) => new Date(d).toLocaleDateString('pt-BR')
const today = () => new Date().toISOString().slice(0, 10)
const PAGAMENTOS = { dinheiro: 'Dinheiro', pix: 'PIX', cartao: 'Cartao', fiado: 'Fiado' }

const emptyItem = () => ({ produtoId: '', quantidade: '1', valorUnit: '', valorTotal: 0 })

export default function Vendas() {
  const [tab, setTab] = useState(0)
  const [vendas, setVendas] = useState([])
  const [clientes, setClientes] = useState([])
  const [produtos, setProdutos] = useState([])
  const [loading, setLoading] = useState(true)
  const [msg, setMsg] = useState({ text: '', type: '' })
  const [submitting, setSubmitting] = useState(false)
  const [filtro, setFiltro] = useState({ dataInicio: '', dataFim: '', status: '' })
  const [vendaForm, setVendaForm] = useState({ clienteId: '', data: today(), formaPagamento: 'dinheiro', observacoes: '' })
  const [itens, setItens] = useState([emptyItem()])

  const load = async () => {
    try {
      setLoading(true)
      const params = {}
      if (filtro.dataInicio) params.dataInicio = filtro.dataInicio
      if (filtro.dataFim) params.dataFim = filtro.dataFim
      if (filtro.status) params.status = filtro.status
      const [v, c, p] = await Promise.all([getVendas(params), getClientes(), getProdutos()])
      setVendas(v.data)
      setClientes(c.data)
      setProdutos(p.data)
    } catch (e) {
      showMsg(e.message, 'danger')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const showMsg = (text, type = 'success') => {
    setMsg({ text, type })
    setTimeout(() => setMsg({ text: '', type: '' }), 4000)
  }

  const handleFiltro = (e) => { e.preventDefault(); load() }

  const handlePagar = async (id) => {
    if (!window.confirm('Marcar venda como paga?')) return
    try {
      await pagarVenda(id)
      showMsg('Venda marcada como paga!')
      load()
    } catch (e) {
      showMsg(e.message, 'danger')
    }
  }

  const updateItem = (i, field, value) => {
    const newItens = [...itens]
    newItens[i] = { ...newItens[i], [field]: value }
    if (field === 'produtoId') {
      const prod = produtos.find(p => p.id === Number(value))
      if (prod) newItens[i].valorUnit = prod.precoVenda
    }
    const q = Number(newItens[i].quantidade || 0)
    const u = Number(newItens[i].valorUnit || 0)
    newItens[i].valorTotal = q * u
    setItens(newItens)
  }

  const addItem = () => setItens([...itens, emptyItem()])
  const removeItem = (i) => { if (itens.length > 1) setItens(itens.filter((_, idx) => idx !== i)) }

  const totalVenda = itens.reduce((s, i) => s + Number(i.valorTotal || 0), 0)

  const handleCriarVenda = async (e) => {
    e.preventDefault()
    if (itens.some(i => !i.produtoId || !i.quantidade || !i.valorUnit)) {
      showMsg('Preencha todos os itens da venda', 'danger')
      return
    }
    setSubmitting(true)
    try {
      await createVenda({
        ...vendaForm,
        itens: itens.map(i => ({
          produtoId: Number(i.produtoId),
          quantidade: Number(i.quantidade),
          valorUnit: Number(i.valorUnit)
        }))
      })
      showMsg('Venda registrada com sucesso!')
      setVendaForm({ clienteId: '', data: today(), formaPagamento: 'dinheiro', observacoes: '' })
      setItens([emptyItem()])
      setTab(0)
      load()
    } catch (e) {
      showMsg(e.message, 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div>
      <div className="page-header"><h2>Vendas</h2></div>

      {msg.text && <div className={'alert alert-' + msg.type}>{msg.text}</div>}

      <div className="tabs">
        <button className={'tab' + (tab === 0 ? ' active' : '')} onClick={() => setTab(0)}>Historico de Vendas</button>
        <button className={'tab' + (tab === 1 ? ' active' : '')} onClick={() => setTab(1)}>+ Nova Venda</button>
      </div>

      {tab === 0 && (
        <div>
          <form onSubmit={handleFiltro}>
            <div className="search-bar">
              <input className="form-control" type="date" value={filtro.dataInicio}
                onChange={e => setFiltro({ ...filtro, dataInicio: e.target.value })} />
              <input className="form-control" type="date" value={filtro.dataFim}
                onChange={e => setFiltro({ ...filtro, dataFim: e.target.value })} />
              <select className="form-control" style={{ maxWidth: 160 }} value={filtro.status}
                onChange={e => setFiltro({ ...filtro, status: e.target.value })}>
                <option value="">Todos os status</option>
                <option value="pago">Pago</option>
                <option value="pendente">Pendente</option>
              </select>
              <button type="submit" className="btn btn-secondary">Filtrar</button>
            </div>
          </form>

          <div className="card">
            {loading ? (
              <div className="spinner"><div className="spinner-inner" /></div>
            ) : (
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Cliente</th>
                      <th>Data</th>
                      <th>Itens</th>
                      <th>Total</th>
                      <th>Pagamento</th>
                      <th>Status</th>
                      <th>Acoes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {vendas.length === 0 ? (
                      <tr>
                        <td colSpan={8}><div className="empty-state"><p>Nenhuma venda encontrada</p></div></td>
                      </tr>
                    ) : vendas.map(v => (
                      <tr key={v.id}>
                        <td style={{ color: 'var(--text-muted)' }}>#{v.id}</td>
                        <td><strong>{v.cliente?.nome}</strong></td>
                        <td>{fmtDate(v.data)}</td>
                        <td>
                          {v.itens?.map(i => (
                            <div key={i.id} style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                              {i.produto?.nome}: {Number(i.quantidade)} x {fmtBRL(i.valorUnit)}
                            </div>
                          ))}
                        </td>
                        <td><strong>{fmtBRL(v.valorTotal)}</strong></td>
                        <td>{PAGAMENTOS[v.formaPagamento] || v.formaPagamento}</td>
                        <td>
                          <span className={'badge ' + (v.status === 'pago' ? 'badge-success' : 'badge-warning')}>
                            {v.status === 'pago' ? 'Pago' : 'Pendente'}
                          </span>
                        </td>
                        <td>
                          {v.status === 'pendente' && (
                            <button className="btn btn-success btn-sm" onClick={() => handlePagar(v.id)}>
                              Receber
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 1 && (
        <div className="card">
          <div className="card-header"><h3>Registrar Nova Venda</h3></div>
          <div className="card-body">
            <form onSubmit={handleCriarVenda}>
              <div className="form-grid form-grid-3" style={{ marginBottom: 20 }}>
                <div className="form-group">
                  <label className="form-label">Cliente <span style={{ color: 'red' }}>*</span></label>
                  <select className="form-control" required value={vendaForm.clienteId}
                    onChange={e => setVendaForm({ ...vendaForm, clienteId: e.target.value })}>
                    <option value="">— Selecione —</option>
                    {clientes.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Data</label>
                  <input className="form-control" type="date" value={vendaForm.data}
                    onChange={e => setVendaForm({ ...vendaForm, data: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Forma de Pagamento</label>
                  <select className="form-control" value={vendaForm.formaPagamento}
                    onChange={e => setVendaForm({ ...vendaForm, formaPagamento: e.target.value })}>
                    <option value="dinheiro">Dinheiro</option>
                    <option value="pix">PIX</option>
                    <option value="cartao">Cartao</option>
                    <option value="fiado">Fiado (a prazo)</option>
                  </select>
                </div>
                <div className="form-group" style={{ gridColumn: '1/-1' }}>
                  <label className="form-label">Observacoes</label>
                  <input className="form-control" value={vendaForm.observacoes}
                    onChange={e => setVendaForm({ ...vendaForm, observacoes: e.target.value })} placeholder="Opcional" />
                </div>
              </div>

              <div style={{ marginBottom: 10 }}>
                <strong style={{ fontSize: 14 }}>Produtos da Venda</strong>
              </div>
              <div className="item-row-header">
                <span>Produto</span>
                <span>Qtde</span>
                <span>Vlr Unit (R$)</span>
                <span>Subtotal</span>
                <span></span>
              </div>

              {itens.map((item, i) => (
                <div key={i} className="item-row">
                  <select className="form-control" required value={item.produtoId}
                    onChange={e => updateItem(i, 'produtoId', e.target.value)}>
                    <option value="">— Produto —</option>
                    {produtos.map(p => <option key={p.id} value={p.id}>{p.nome}</option>)}
                  </select>
                  <input className="form-control" type="number" min="0.5" step="0.5" required
                    value={item.quantidade} onChange={e => updateItem(i, 'quantidade', e.target.value)} />
                  <input className="form-control" type="number" min="0" step="0.01" required
                    value={item.valorUnit} onChange={e => updateItem(i, 'valorUnit', e.target.value)} placeholder="0.00" />
                  <div style={{ padding: '9px 0', fontWeight: 600, fontSize: 13 }}>
                    {fmtBRL(item.valorTotal)}
                  </div>
                  <button type="button" className="btn btn-danger btn-sm" onClick={() => removeItem(i)}
                    title="Remover item">×</button>
                </div>
              ))}

              <button type="button" className="btn btn-secondary btn-sm" onClick={addItem}
                style={{ marginBottom: 16 }}>
                + Adicionar Produto
              </button>

              <div className="total-row">
                <span>Total da Venda:</span>
                <strong style={{ color: 'var(--primary)', fontSize: 20 }}>{fmtBRL(totalVenda)}</strong>
              </div>

              {vendaForm.formaPagamento === 'fiado' && (
                <div className="alert alert-warning" style={{ marginTop: 12 }}>
                  Venda a prazo: sera gerada automaticamente uma conta a receber com vencimento em 30 dias.
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 20 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setTab(0)}>Cancelar</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Registrando...' : 'Confirmar Venda'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
