import { useState, useEffect } from 'react'
import { getDashboard } from '../services/api'

const fmtBRL = (v) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0)
const fmtDate = (d) => new Date(d).toLocaleDateString('pt-BR')
const PAGAMENTOS = { dinheiro: 'Dinheiro', pix: 'PIX', cartao: 'Cartão', fiado: 'Fiado' }

export default function Dashboard() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    getDashboard()
      .then(r => setData(r.data))
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="spinner"><div className="spinner-inner" /></div>
  if (error) return <div className="alert alert-danger">{error}</div>
  if (!data) return null

  return (
    <div>
      <div className="stats-grid">
        <div className="stat-card green">
          <div className="stat-label">Total a Receber</div>
          <div className="stat-value">{fmtBRL(data.totalReceber)}</div>
          <div className="stat-sub">Contas em aberto</div>
        </div>
        <div className="stat-card red">
          <div className="stat-label">Total a Pagar</div>
          <div className="stat-value">{fmtBRL(data.totalPagar)}</div>
          <div className="stat-sub">Contas em aberto</div>
        </div>
        <div className="stat-card blue">
          <div className="stat-label">Vendas do Dia</div>
          <div className="stat-value">{fmtBRL(data.vendasHoje.total)}</div>
          <div className="stat-sub">{data.vendasHoje.quantidade} venda(s) hoje</div>
        </div>
        <div className="stat-card orange">
          <div className="stat-label">Alertas de Estoque</div>
          <div className="stat-value">{data.produtosBaixoEstoque.length}</div>
          <div className="stat-sub">Produto(s) com estoque baixo</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginTop: 4 }}>
        <div className="card">
          <div className="card-header"><h3>Estoque Baixo</h3></div>
          {data.produtosBaixoEstoque.length === 0 ? (
            <div className="card-body"><div className="empty-state"><p>Todos os produtos OK</p></div></div>
          ) : (
            <div className="table-container">
              <table>
                <thead><tr><th>Produto</th><th>Novo</th><th>Antigo</th><th>Balcao</th><th>Total</th><th>Min</th></tr></thead>
                <tbody>
                  {data.produtosBaixoEstoque.map(p => (
                    <tr key={p.id}>
                      <td><strong>{p.nome}</strong></td>
                      <td style={{ color: 'var(--primary)' }}>{p.estoqueNovo}</td>
                      <td style={{ color: 'var(--warning)' }}>{p.estoqueAntigo}</td>
                      <td style={{ color: 'var(--success)' }}>{p.estoqueBalcao}</td>
                      <td><strong>{p.total}</strong></td>
                      <td><span className="badge badge-danger">{p.estoqueMinimo}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header"><h3>Ultimas Vendas</h3></div>
          {data.ultimasVendas.length === 0 ? (
            <div className="card-body"><div className="empty-state"><p>Nenhuma venda ainda</p></div></div>
          ) : (
            <div className="table-container">
              <table>
                <thead><tr><th>Cliente</th><th>Total</th><th>Pagamento</th><th>Status</th><th>Data</th></tr></thead>
                <tbody>
                  {data.ultimasVendas.map(v => (
                    <tr key={v.id}>
                      <td>{v.cliente?.nome}</td>
                      <td><strong>{fmtBRL(v.valorTotal)}</strong></td>
                      <td>{PAGAMENTOS[v.formaPagamento] || v.formaPagamento}</td>
                      <td>
                        <span className={'badge ' + (v.status === 'pago' ? 'badge-success' : 'badge-warning')}>
                          {v.status === 'pago' ? 'Pago' : 'Pendente'}
                        </span>
                      </td>
                      <td>{fmtDate(v.data)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
