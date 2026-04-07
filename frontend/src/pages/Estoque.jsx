import { useState, useEffect } from 'react'
import { getEstoque, entradaEstoque, movimentarEstoque, getFornecedores, getProdutos } from '../services/api'

const fmt = (v) => Number(v||0).toFixed(0)
const fmtBRL = (v) => new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(v||0)
const today = () => new Date().toISOString().slice(0,10)

export default function Estoque() {
  const [tab, setTab] = useState(0)
  const [estoques, setEstoques] = useState([])
  const [fornecedores, setFornecedores] = useState([])
  const [produtos, setProdutos] = useState([])
  const [loading, setLoading] = useState(true)
  const [msg, setMsg] = useState({ text:'', type:'' })
  const [entradaForm, setEntradaForm] = useState({ fornecedorId:'', produtoId:'', quantidade:'', precoCompra:'', data:today(), observacoes:'' })
  const [movForm, setMovForm] = useState({ produtoId:'', tipo:'novo_para_antigo', quantidade:'', observacoes:'' })
  const [submitting, setSubmitting] = useState(false)

  const load = async () => {
    try {
      setLoading(true)
      const [e, f, p] = await Promise.all([getEstoque(), getFornecedores(), getProdutos()])
      setEstoques(e.data)
      setFornecedores(f.data)
      setProdutos(p.data)
    } catch(err) { showMsg(err.message,'danger') }
    finally { setLoading(false) }
  }
  useEffect(()=>{ load() },[])

  const showMsg = (text, type='success') => { setMsg({text,type}); setTimeout(()=>setMsg({text:'',type:''}),4000) }

  const handleEntrada = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await entradaEstoque(entradaForm)
      showMsg('Entrada registrada com sucesso!')
      setEntradaForm({ fornecedorId:'', produtoId:'', quantidade:'', precoCompra:'', data:today(), observacoes:'' })
      load()
    } catch(err) { showMsg(err.message,'danger') }
    finally { setSubmitting(false) }
  }

  const handleMovimentar = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await movimentarEstoque(movForm)
      showMsg('Movimentação realizada!')
      setMovForm({ produtoId:'', tipo:'novo_para_antigo', quantidade:'', observacoes:'' })
      load()
    } catch(err) { showMsg(err.message,'danger') }
    finally { setSubmitting(false) }
  }

  const selectedProduto = estoques.find(e=>e.produtoId===Number(movForm.produtoId))

  const tabs = ['Visão Geral','Registrar Entrada','Movimentar Estoque']

  return (
    <div>
      <div className="page-header"><h2>Estoque</h2></div>
      {msg.text && <div className={'alert alert-'+msg.type}>{msg.text}</div>}
      <div className="tabs">
        {tabs.map((t,i)=><button key={i} className={'tab'+(tab===i?' active':'')} onClick={()=>setTab(i)}>{t}</button>)}
      </div>

      {tab===0 && (
        <div className="card">
          {loading ? <div className="spinner"><div className="spinner-inner"/></div> : (
          <div className="table-container">
            <table>
              <thead><tr>
                <th>Produto</th><th>Tipo</th>
                <th style={{color:'var(--primary)'}}>Novo</th>
                <th style={{color:'var(--warning)'}}>Antigo</th>
                <th style={{color:'var(--success)'}}>Balcão</th>
                <th>Total</th><th>Mínimo</th><th>Status</th>
              </tr></thead>
              <tbody>
                {estoques.map(e=>{
                  const total=Number(e.estoqueNovo)+Number(e.estoqueAntigo)+Number(e.estoqueBalcao)
                  const baixo=total<=Number(e.produto.estoqueMinimo)
                  return(
                    <tr key={e.id}>
                      <td><strong>{e.produto.nome}</strong></td>
                      <td>{e.produto.tipo}</td>
                      <td><strong style={{color:'var(--primary)'}}>{fmt(e.estoqueNovo)}</strong></td>
                      <td><strong style={{color:'var(--warning)'}}>{fmt(e.estoqueAntigo)}</strong></td>
                      <td><strong style={{color:'var(--success)'}}>{fmt(e.estoqueBalcao)}</strong></td>
                      <td><strong>{total}</strong></td>
                      <td>{fmt(e.produto.estoqueMinimo)}</td>
                      <td><span className={'badge '+(baixo?'badge-danger':'badge-success')}>{baixo?'BAIXO':'OK'}</span></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          )}
        </div>
      )}

      {tab===1 && (
        <div className="card">
          <div className="card-header"><h3>Registrar Entrada de Estoque</h3></div>
          <div className="card-body">
            <form onSubmit={handleEntrada}>
              <div className="form-grid form-grid-2">
                <div className="form-group">
                  <label className="form-label">Fornecedor *</label>
                  <select className="form-control" required value={entradaForm.fornecedorId} onChange={e=>setEntradaForm({...entradaForm,fornecedorId:e.target.value})}>
                    <option value="">— Selecione —</option>
                    {fornecedores.map(f=><option key={f.id} value={f.id}>{f.nome}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Produto *</label>
                  <select className="form-control" required value={entradaForm.produtoId} onChange={e=>setEntradaForm({...entradaForm,produtoId:e.target.value})}>
                    <option value="">— Selecione —</option>
                    {produtos.map(p=><option key={p.id} value={p.id}>{p.nome}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Quantidade *</label>
                  <input className="form-control" type="number" step="0.5" min="0.5" required value={entradaForm.quantidade} onChange={e=>setEntradaForm({...entradaForm,quantidade:e.target.value})} placeholder="Ex: 10" />
                </div>
                <div className="form-group">
                  <label className="form-label">Preço de Compra (R$) *</label>
                  <input className="form-control" type="number" step="0.01" min="0" required value={entradaForm.precoCompra} onChange={e=>setEntradaForm({...entradaForm,precoCompra:e.target.value})} placeholder="0.00" />
                </div>
                <div className="form-group">
                  <label className="form-label">Data</label>
                  <input className="form-control" type="date" value={entradaForm.data} onChange={e=>setEntradaForm({...entradaForm,data:e.target.value})} />
                </div>
                <div className="form-group">
                  <label className="form-label">Observações</label>
                  <input className="form-control" value={entradaForm.observacoes} onChange={e=>setEntradaForm({...entradaForm,observacoes:e.target.value})} placeholder="Opcional" />
                </div>
              </div>
              {entradaForm.quantidade && entradaForm.precoCompra && (
                <div className="alert alert-info" style={{marginTop:12}}>
                  Total da compra: {fmtBRL(Number(entradaForm.quantidade)*Number(entradaForm.precoCompra))}
                </div>
              )}
              <div style={{marginTop:20,display:'flex',justifyContent:'flex-end'}}>
                <button className="btn btn-primary" type="submit" disabled={submitting}>
                  {submitting ? 'Salvando...' : '+ Registrar Entrada'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {tab===2 && (
        <div className="card">
          <div className="card-header"><h3>Movimentar Estoque</h3></div>
          <div className="card-body">
            {selectedProduto && (
              <div className="alert alert-info" style={{marginBottom:20}}>
                <strong>Estoque atual de {selectedProduto.produto.nome}:</strong>
                <span style={{marginLeft:12}}>
                  <span style={{color:'var(--primary)'}}>Novo: {fmt(selectedProduto.estoqueNovo)}</span> &nbsp;|&nbsp;
                  <span style={{color:'var(--warning)'}}>Antigo: {fmt(selectedProduto.estoqueAntigo)}</span> &nbsp;|&nbsp;
                  <span style={{color:'var(--success)'}}>Balcão: {fmt(selectedProduto.estoqueBalcao)}</span>
                </span>
              </div>
            )}
            <form onSubmit={handleMovimentar}>
              <div className="form-grid form-grid-2">
                <div className="form-group">
                  <label className="form-label">Produto *</label>
                  <select className="form-control" required value={movForm.produtoId} onChange={e=>setMovForm({...movForm,produtoId:e.target.value})}>
                    <option value="">— Selecione —</option>
                    {produtos.map(p=><option key={p.id} value={p.id}>{p.nome}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Tipo de Movimentação *</label>
                  <select className="form-control" value={movForm.tipo} onChange={e=>setMovForm({...movForm,tipo:e.target.value})}>
                    <option value="novo_para_antigo">Novo → Antigo</option>
                    <option value="novo_para_balcao">Novo → Balcão</option>
                    <option value="antigo_para_balcao">Antigo → Balcão</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Quantidade *</label>
                  <input className="form-control" type="number" step="0.5" min="0.5" required value={movForm.quantidade} onChange={e=>setMovForm({...movForm,quantidade:e.target.value})} />
                </div>
                <div className="form-group">
                  <label className="form-label">Observações</label>
                  <input className="form-control" value={movForm.observacoes} onChange={e=>setMovForm({...movForm,observacoes:e.target.value})} placeholder="Opcional" />
                </div>
              </div>
              <div style={{marginTop:20,display:'flex',justifyContent:'flex-end'}}>
                <button className="btn btn-primary" type="submit" disabled={submitting}>
                  {submitting ? 'Salvando...' : 'Movimentar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
