import { useState, useEffect } from 'react'
import Modal from '../components/Modal'
import {
  getContasPagar, createContaPagar, pagarConta,
  getContasReceber, createContaReceber, receberConta,
  getRelatorioLucro, getFornecedores, getClientes
} from '../services/api'

const fmtBRL = (v) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0)
const fmtDate = (d) => new Date(d).toLocaleDateString('pt-BR')
const today = () => new Date().toISOString().slice(0, 10)
const monthStart = () => new Date().toISOString().slice(0, 7) + '-01'
const isVencida = (d, status) => status === 'pendente' && new Date(d) < new Date()

export default function Financeiro() {
  const [tab, setTab] = useState(0)
  const [contasPagar, setContasPagar] = useState([])
  const [contasReceber, setContasReceber] = useState([])
  const [fornecedores, setFornecedores] = useState([])
  const [clientes, setClientes] = useState([])
  const [loading, setLoading] = useState(true)
  const [msg, setMsg] = useState({ text: '', type: '' })
  const [filtroStatus, setFiltroStatus] = useState('')
  const [modalPagar, setModalPagar] = useState(false)
  const [modalReceber, setModalReceber] = useState(false)
  const [formPagar, setFormPagar] = useState({ fornecedorId: '', descricao: '', valor: '', vencimento: '', observacoes: '' })
  const [formReceber, setFormReceber] = useState({ clienteId: '', descricao: '', valor: '', vencimento: '', observacoes: '' })
  const [relatorio, setRelatorio] = useState(null)
  const [relPeriodo, setRelPeriodo] = useState({ dataInicio: monthStart(), dataFim: today() })
  const [relLoading, setRelLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const load = async () => {
    try {
      setLoading(true)
      const params = filtroStatus ? { status: filtroStatus } : {}
      const [cp, cr, f, c] = await Promise.all([
        getContasPagar(params), getContasReceber(params),
        getFornecedores(), getClientes()
      ])
      setContasPagar(cp.data)
      setContasReceber(cr.data)
      setFornecedores(f.data)
      setClientes(c.data)
    } catch (e) {
      showMsg(e.message, 'danger')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [filtroStatus])

  const showMsg = (text, type = 'success') => {
    setMsg({ text, type })
    setTimeout(() => setMsg({ text: '', type: '' }), 4000)
  }

  const handlePagarConta = async (id) => {
    if (!window.confirm('Confirmar pagamento?')) return
    try { await pagarConta(id); showMsg('Conta paga com sucesso!'); load() }
    catch (e) { showMsg(e.message, 'danger') }
  }

  const handleReceberConta = async (id) => {
    if (!window.confirm('Confirmar recebimento?')) return
    try { await receberConta(id); showMsg('Recebimento registrado!'); load() }
    catch (e) { showMsg(e.message, 'danger') }
  }

  const handleSalvarPagar = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await createContaPagar(formPagar)
      setModalPagar(false)
      showMsg('Conta a pagar criada!')
      load()
    } catch (e) {
      showMsg(e.message, 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const handleSalvarReceber = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await createContaReceber(formReceber)
      setModalReceber(false)
      showMsg('Conta a receber criada!')
      load()
    } catch (e) {
      showMsg(e.message, 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const gerarRelatorio = async () => {
    setRelLoading(true)
    try {
      const r = await getRelatorioLucro(relPeriodo)
      setRelatorio(r.data)
    } catch (e) {
      showMsg(e.message, 'danger')
    } finally {
      setRelLoading(false)
    }
  }

  const totalPendentePagar = contasPagar
    .filter(c => c.status === 'pendente')
    .reduce((s, c) => s + Number(c.valor), 0)

  const totalPendenteReceber = contasReceber
    .filter(c => c.status === 'pendente')
    .reduce((s, c) => s + Number(c.valor), 0)

  return (
    <div>
      <div className="page-header"><h2>Financeiro</h2></div>

      {msg.text && <div className={'alert alert-' + msg.type}>{msg.text}</div>}

      <div className="tabs">
        <button className={'tab' + (tab === 0 ? ' active' : '')} onClick={() => setTab(0)}>Contas a Pagar</button>
        <button className={'tab' + (tab === 1 ? ' active' : '')} onClick={() => setTab(1)}>Contas a Receber</button>
        <button className={'tab' + (tab === 2 ? ' active' : '')} onClick={() => setTab(2)}>Relatorios</button>
      </div>

      {tab === 0 && (
        <div>
          <div className="stats-grid" style={{ marginBottom: 16 }}>
            <div className="stat-card red">
              <div className="stat-label">Total Pendente a Pagar</div>
              <div className="stat-value">{fmtBRL(totalPendentePagar)}</div>
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <select className="form-control" style={{ maxWidth: 180 }} value={filtroStatus}
              onChange={e => setFiltroStatus(e.target.value)}>
              <option value="">Todos</option>
              <option value="pendente">Pendente</option>
              <option value="pago">Pago</option>
            </select>
            <button className="btn btn-primary" onClick={() => {
              setFormPagar({ fornecedorId: '', descricao: '', valor: '', vencimento: '', observacoes: '' })
              setModalPagar(true)
            }}>+ Nova Conta</button>
          </div>
          <div className="card">
            {loading ? <div className="spinner"><div className="spinner-inner" /></div> : (
              <div className="table-container">
                <table>
                  <thead>
                    <tr><th>Fornecedor</th><th>Descricao</th><th>Valor</th><th>Vencimento</th><th>Status</th><th>Acoes</th></tr>
                  </thead>
                  <tbody>
                    {contasPagar.length === 0 ? (
                      <tr><td colSpan={6}><div className="empty-state"><p>Nenhuma conta encontrada</p></div></td></tr>
                    ) : contasPagar.map(c => (
                      <tr key={c.id} style={isVencida(c.vencimento, c.status) ? { background: '#FEF2F2' } : {}}>
                        <td><strong>{c.fornecedor?.nome}</strong></td>
                        <td>{c.descricao}</td>
                        <td><strong>{fmtBRL(c.valor)}</strong></td>
                        <td style={isVencida(c.vencimento, c.status) ? { color: 'var(--danger)', fontWeight: 700 } : {}}>
                          {fmtDate(c.vencimento)}
                          {isVencida(c.vencimento, c.status) && <span style={{ fontSize: 11, marginLeft: 6 }}>VENCIDA</span>}
                        </td>
                        <td>
                          <span className={'badge ' + (c.status === 'pago' ? 'badge-success' : 'badge-warning')}>
                            {c.status === 'pago' ? 'Pago' : 'Pendente'}
                          </span>
                        </td>
                        <td>
                          {c.status === 'pendente' && (
                            <button className="btn btn-success btn-sm" onClick={() => handlePagarConta(c.id)}>Pagar</button>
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
        <div>
          <div className="stats-grid" style={{ marginBottom: 16 }}>
            <div className="stat-card green">
              <div className="stat-label">Total Pendente a Receber</div>
              <div className="stat-value">{fmtBRL(totalPendenteReceber)}</div>
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <select className="form-control" style={{ maxWidth: 180 }} value={filtroStatus}
              onChange={e => setFiltroStatus(e.target.value)}>
              <option value="">Todos</option>
              <option value="pendente">Pendente</option>
              <option value="recebido">Recebido</option>
            </select>
            <button className="btn btn-primary" onClick={() => {
              setFormReceber({ clienteId: '', descricao: '', valor: '', vencimento: '', observacoes: '' })
              setModalReceber(true)
            }}>+ Nova Conta</button>
          </div>
          <div className="card">
            {loading ? <div className="spinner"><div className="spinner-inner" /></div> : (
              <div className="table-container">
                <table>
                  <thead>
                    <tr><th>Cliente</th><th>Descricao</th><th>Valor</th><th>Vencimento</th><th>Status</th><th>Acoes</th></tr>
                  </thead>
                  <tbody>
                    {contasReceber.length === 0 ? (
                      <tr><td colSpan={6}><div className="empty-state"><p>Nenhuma conta encontrada</p></div></td></tr>
                    ) : contasReceber.map(c => (
                      <tr key={c.id} style={isVencida(c.vencimento, c.status) ? { background: '#FEF2F2' } : {}}>
                        <td><strong>{c.cliente?.nome}</strong></td>
                        <td>
                          {c.descricao}
                          {c.venda && <span style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 6 }}>(Venda #{c.venda.id})</span>}
                        </td>
                        <td><strong>{fmtBRL(c.valor)}</strong></td>
                        <td style={isVencida(c.vencimento, c.status) ? { color: 'var(--danger)', fontWeight: 700 } : {}}>
                          {fmtDate(c.vencimento)}
                          {isVencida(c.vencimento, c.status) && <span style={{ fontSize: 11, marginLeft: 6 }}>VENCIDA</span>}
                        </td>
                        <td>
                          <span className={'badge ' + (c.status === 'recebido' ? 'badge-success' : 'badge-warning')}>
                            {c.status === 'recebido' ? 'Recebido' : 'Pendente'}
                          </span>
                        </td>
                        <td>
                          {c.status === 'pendente' && (
                            <button className="btn btn-success btn-sm" onClick={() => handleReceberConta(c.id)}>Receber</button>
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

      {tab === 2 && (
        <div>
          <div className="card" style={{ marginBottom: 20 }}>
            <div className="card-header"><h3>Relatorio de Lucro por Periodo</h3></div>
            <div className="card-body">
              <div className="form-grid form-grid-3">
                <div className="form-group">
                  <label className="form-label">Data Inicio</label>
                  <input className="form-control" type="date" value={relPeriodo.dataInicio}
                    onChange={e => setRelPeriodo({ ...relPeriodo, dataInicio: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Data Fim</label>
                  <input className="form-control" type="date" value={relPeriodo.dataFim}
                    onChange={e => setRelPeriodo({ ...relPeriodo, dataFim: e.target.value })} />
                </div>
                <div className="form-group" style={{ justifyContent: 'flex-end' }}>
                  <label className="form-label">&nbsp;</label>
                  <button className="btn btn-primary" onClick={gerarRelatorio} disabled={relLoading}>
                    {relLoading ? 'Gerando...' : 'Gerar Relatorio'}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {relatorio && (
            <div>
              <div className="stats-grid">
                <div className="stat-card blue">
                  <div className="stat-label">Receita Total</div>
                  <div className="stat-value">{fmtBRL(relatorio.receita)}</div>
                </div>
                <div className="stat-card red">
                  <div className="stat-label">Custo Total</div>
                  <div className="stat-value">{fmtBRL(relatorio.custo)}</div>
                </div>
                <div className="stat-card green">
                  <div className="stat-label">Lucro</div>
                  <div className="stat-value">{fmtBRL(relatorio.lucro)}</div>
                </div>
                <div className="stat-card orange">
                  <div className="stat-label">Margem</div>
                  <div className="stat-value">{relatorio.margem}%</div>
                </div>
              </div>

              <div className="card">
                <div className="card-header"><h3>Produtos Mais Vendidos</h3></div>
                <div className="table-container">
                  <table>
                    <thead>
                      <tr><th>Produto</th><th>Qtd Vendida</th><th>Receita</th><th>Custo</th><th>Lucro</th></tr>
                    </thead>
                    <tbody>
                      {relatorio.produtosMaisVendidos.length === 0 ? (
                        <tr><td colSpan={5}><div className="empty-state"><p>Sem dados no periodo</p></div></td></tr>
                      ) : relatorio.produtosMaisVendidos.map((p, i) => (
                        <tr key={i}>
                          <td><strong>{p.nome}</strong></td>
                          <td>{Number(p.quantidade).toFixed(1)}</td>
                          <td>{fmtBRL(p.receita)}</td>
                          <td>{fmtBRL(p.custo)}</td>
                          <td><strong style={{ color: 'var(--success)' }}>{fmtBRL(p.lucro)}</strong></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      <Modal
        isOpen={modalPagar}
        onClose={() => setModalPagar(false)}
        title="Nova Conta a Pagar"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setModalPagar(false)}>Cancelar</button>
            <button className="btn btn-primary" form="form-pagar" type="submit" disabled={submitting}>
              {submitting ? 'Salvando...' : 'Salvar'}
            </button>
          </>
        }
      >
        <form id="form-pagar" onSubmit={handleSalvarPagar}>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Fornecedor <span style={{ color: 'red' }}>*</span></label>
              <select className="form-control" required value={formPagar.fornecedorId}
                onChange={e => setFormPagar({ ...formPagar, fornecedorId: e.target.value })}>
                <option value="">— Selecione —</option>
                {fornecedores.map(f => <option key={f.id} value={f.id}>{f.nome}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Descricao <span style={{ color: 'red' }}>*</span></label>
              <input className="form-control" required value={formPagar.descricao}
                onChange={e => setFormPagar({ ...formPagar, descricao: e.target.value })} placeholder="Ex: Compra de ovos" />
            </div>
            <div className="form-grid form-grid-2">
              <div className="form-group">
                <label className="form-label">Valor (R$) <span style={{ color: 'red' }}>*</span></label>
                <input className="form-control" type="number" step="0.01" min="0" required
                  value={formPagar.valor} onChange={e => setFormPagar({ ...formPagar, valor: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Vencimento <span style={{ color: 'red' }}>*</span></label>
                <input className="form-control" type="date" required
                  value={formPagar.vencimento} onChange={e => setFormPagar({ ...formPagar, vencimento: e.target.value })} />
              </div>
            </div>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={modalReceber}
        onClose={() => setModalReceber(false)}
        title="Nova Conta a Receber"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setModalReceber(false)}>Cancelar</button>
            <button className="btn btn-primary" form="form-receber" type="submit" disabled={submitting}>
              {submitting ? 'Salvando...' : 'Salvar'}
            </button>
          </>
        }
      >
        <form id="form-receber" onSubmit={handleSalvarReceber}>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Cliente <span style={{ color: 'red' }}>*</span></label>
              <select className="form-control" required value={formReceber.clienteId}
                onChange={e => setFormReceber({ ...formReceber, clienteId: e.target.value })}>
                <option value="">— Selecione —</option>
                {clientes.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Descricao <span style={{ color: 'red' }}>*</span></label>
              <input className="form-control" required value={formReceber.descricao}
                onChange={e => setFormReceber({ ...formReceber, descricao: e.target.value })} placeholder="Ex: Venda de ovos" />
            </div>
            <div className="form-grid form-grid-2">
              <div className="form-group">
                <label className="form-label">Valor (R$) <span style={{ color: 'red' }}>*</span></label>
                <input className="form-control" type="number" step="0.01" min="0" required
                  value={formReceber.valor} onChange={e => setFormReceber({ ...formReceber, valor: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Vencimento <span style={{ color: 'red' }}>*</span></label>
                <input className="form-control" type="date" required
                  value={formReceber.vencimento} onChange={e => setFormReceber({ ...formReceber, vencimento: e.target.value })} />
              </div>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  )
}
