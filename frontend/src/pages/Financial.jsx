import { useEffect, useState, useCallback } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
  AreaChart, Area,
} from 'recharts';
import { financialAPI, suppliersAPI, clientsAPI } from '../services/api';

const fmt  = v => parseFloat(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const today = () => new Date().toISOString().slice(0, 10);
const monthStart = () => new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10);

const STATUS_CFG = {
  pending:   { label: 'Pendente',  cls: 'badge-warning' },
  paid:      { label: 'Pago',      cls: 'badge-success' },
  received:  { label: 'Recebido', cls: 'badge-success' },
  overdue:   { label: 'Vencido',  cls: 'badge-danger' },
  cancelled: { label: 'Cancelado', cls: 'badge-gray' },
};
const EXP_CATS = ['frete','embalagem','combustivel','salario','aluguel','outros'];

const TABS = [
  ['payable',    '📤 A Pagar'],
  ['receivable', '📥 A Receber'],
  ['expenses',   '💸 Despesas'],
  ['report',     '📊 Relatórios'],
];

export default function Financial() {
  const [tab,        setTab]       = useState('payable');
  const [payable,    setPayable]   = useState([]);
  const [receivable, setReceivable]= useState([]);
  const [expenses,   setExpenses]  = useState([]);
  const [suppliers,  setSuppliers] = useState([]);
  const [clients,    setClients]   = useState([]);
  const [loading,    setLoading]   = useState(true);
  const [modal,      setModal]     = useState(null);
  const [form,       setForm]      = useState({});
  const [error,      setError]     = useState('');
  const [toast,      setToast]     = useState({ msg:'', type:'' });

  // Reports
  const [profitData, setProfitData]   = useState(null);
  const [salesData,  setSalesData]    = useState(null);
  const [cashData,   setCashData]     = useState(null);
  const [reportDates, setReportDates] = useState({ start: monthStart(), end: today() });

  const notify = (msg, type='success') => {
    setToast({ msg, type });
    setTimeout(() => setToast({ msg:'', type:'' }), 3000);
  };

  const load = useCallback(() => {
    setLoading(true);
    Promise.all([
      financialAPI.getPayable({}), financialAPI.getReceivable({}),
      financialAPI.getExpenses({}), suppliersAPI.getAll(), clientsAPI.getAll(),
    ])
      .then(([p, r, e, s, c]) => {
        setPayable(p.data); setReceivable(r.data); setExpenses(e.data);
        setSuppliers(s.data); setClients(c.data);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(load, [load]);

  const totalPending = payable.filter(p => ['pending','overdue'].includes(p.status)).reduce((s,p)=>s+parseFloat(p.value),0);
  const totalOverdue = payable.filter(p => p.status==='overdue').reduce((s,p)=>s+parseFloat(p.value),0);
  const totalToGet   = receivable.filter(r => ['pending','overdue'].includes(r.status)).reduce((s,r)=>s+parseFloat(r.value),0);
  const totalExpenses = expenses.reduce((s,e)=>s+parseFloat(e.value),0);

  const pay     = async (id) => { if(!confirm('Marcar como pago?'))return; try{await financialAPI.payPayable(id);notify('Pago!');load();}catch(e){notify(e.message,'error');} };
  const receive = async (id) => { if(!confirm('Marcar como recebido?'))return; try{await financialAPI.receiveReceivable(id);notify('Recebido!');load();}catch(e){notify(e.message,'error');} };
  const delExp  = async (id) => { if(!confirm('Remover despesa?'))return; try{await financialAPI.deleteExpense(id);load();}catch(e){notify(e.message,'error');} };

  const savePayable = async (e) => {
    e.preventDefault(); setError('');
    try { await financialAPI.createPayable(form); notify('Conta criada!'); load(); setModal(null); }
    catch(err) { setError(err.message); }
  };
  const saveReceivable = async (e) => {
    e.preventDefault(); setError('');
    try { await financialAPI.createReceivable(form); notify('Conta criada!'); load(); setModal(null); }
    catch(err) { setError(err.message); }
  };
  const saveExpense = async (e) => {
    e.preventDefault(); setError('');
    try { await financialAPI.createExpense(form); notify('Despesa salva!'); load(); setModal(null); }
    catch(err) { setError(err.message); }
  };

  const loadReports = async () => {
    try {
      const [p, s, c] = await Promise.all([
        financialAPI.profitReport(reportDates),
        financialAPI.salesReport(reportDates),
        financialAPI.cashFlow(reportDates),
      ]);
      setProfitData(p.data); setSalesData(s.data); setCashData(c.data);
    } catch (err) { notify(err.message, 'error'); }
  };

  // Chart data
  const cashChartData = (() => {
    if (!cashData) return [];
    const map = {};
    (cashData.income || []).forEach(r => { map[r.date] = { date: r.date, receita: parseFloat(r.amount), despesa: 0 }; });
    (cashData.expenses || []).forEach(r => {
      if (map[r.date]) map[r.date].despesa = parseFloat(r.amount);
      else map[r.date] = { date: r.date, receita: 0, despesa: parseFloat(r.amount) };
    });
    return Object.values(map).sort((a,b) => a.date.localeCompare(b.date))
      .map(r => ({ ...r, date: new Date(r.date).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'}) }));
  })();

  return (
    <div className="space-y-5">
      <h2 className="text-xl font-bold text-gray-800">Financeiro</h2>

      {toast.msg && (
        <div className={`rounded-xl px-4 py-3 text-sm border ${
          toast.type==='error' ? 'bg-red-50 border-red-200 text-red-700' : 'bg-green-50 border-green-200 text-green-700'
        }`}>{toast.msg}</div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { icon:'📤', bg:'bg-red-50', val:fmt(totalPending),  label:'A Pagar (total)',  cls:'text-red-500' },
          { icon:'⚠️', bg:'bg-yellow-50', val:fmt(totalOverdue), label:'Vencido (pagar)', cls:totalOverdue>0?'text-yellow-600':'' },
          { icon:'📥', bg:'bg-green-50',  val:fmt(totalToGet),  label:'A Receber',        cls:'text-green-600' },
          { icon:'💸', bg:'bg-purple-50', val:fmt(totalExpenses),label:'Despesas (total)', cls:'text-purple-600' },
        ].map((s, i) => (
          <div key={i} className="card p-5 flex items-center gap-4">
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center text-xl flex-shrink-0 ${s.bg}`}>{s.icon}</div>
            <div>
              <p className={`text-xl font-bold currency ${s.cls}`}>{s.val}</p>
              <p className="text-xs text-gray-500 mt-0.5">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-gray-200">
        {TABS.map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)}
            className={`px-4 py-2.5 text-sm font-medium rounded-t-lg border-b-2 -mb-px transition-colors ${
              tab===key ? 'border-brand-500 text-brand-600 bg-brand-50' : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
            }`}>
            {label}
          </button>
        ))}
      </div>

      {/* ── A Pagar ── */}
      {tab==='payable' && (
        <div className="card">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <span className="font-semibold text-gray-700 text-sm">Contas a Pagar</span>
            <button className="btn btn-primary btn-sm" onClick={()=>{setForm({supplier_id:'',description:'',value:'',due_date:today(),notes:''});setError('');setModal('payable');}}>+ Nova</button>
          </div>
          {loading ? <div className="flex items-center justify-center h-24 text-gray-400 gap-2"><div className="w-4 h-4 border-2 border-gray-200 border-t-brand-500 rounded-full animate-spin"/>Carregando...</div> : (
            <div className="overflow-x-auto">
              <table className="table-auto w-full">
                <thead><tr><th>Fornecedor</th><th>Descrição</th><th>Vencimento</th><th className="text-right">Valor</th><th>Status</th><th></th></tr></thead>
                <tbody>
                  {payable.length===0 && <tr><td colSpan={6} className="text-center py-8 text-gray-400">Nenhuma conta</td></tr>}
                  {payable.map(p => (
                    <tr key={p.id}>
                      <td className="text-gray-600">{p.supplier_name||'—'}</td>
                      <td className="font-medium">{p.description}</td>
                      <td className={`text-sm ${p.status==='overdue'?'text-red-500 font-semibold':''}`}>
                        {p.due_date ? new Date(p.due_date).toLocaleDateString('pt-BR') : '—'}
                      </td>
                      <td className="text-right font-bold currency">{fmt(p.value)}</td>
                      <td><span className={`badge ${STATUS_CFG[p.status]?.cls||'badge-gray'}`}>{STATUS_CFG[p.status]?.label||p.status}</span></td>
                      <td>
                        {['pending','overdue'].includes(p.status) && (
                          <button className="btn btn-success btn-sm" onClick={()=>pay(p.id)}>✓ Pagar</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ── A Receber ── */}
      {tab==='receivable' && (
        <div className="card">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <span className="font-semibold text-gray-700 text-sm">Contas a Receber</span>
            <button className="btn btn-primary btn-sm" onClick={()=>{setForm({client_id:'',description:'',value:'',due_date:today(),notes:''});setError('');setModal('receivable');}}>+ Nova</button>
          </div>
          {loading ? <div className="flex items-center justify-center h-24 text-gray-400 gap-2"><div className="w-4 h-4 border-2 border-gray-200 border-t-brand-500 rounded-full animate-spin"/>Carregando...</div> : (
            <div className="overflow-x-auto">
              <table className="table-auto w-full">
                <thead><tr><th>Cliente</th><th>Descrição</th><th>Vencimento</th><th className="text-right">Valor</th><th>Status</th><th></th></tr></thead>
                <tbody>
                  {receivable.length===0 && <tr><td colSpan={6} className="text-center py-8 text-gray-400">Nenhuma conta</td></tr>}
                  {receivable.map(r => (
                    <tr key={r.id}>
                      <td className="font-medium">{r.client_name||'—'}</td>
                      <td className="text-gray-600">{r.description}</td>
                      <td className={`text-sm ${r.status==='overdue'?'text-red-500 font-semibold':''}`}>
                        {r.due_date ? new Date(r.due_date).toLocaleDateString('pt-BR') : '—'}
                      </td>
                      <td className="text-right font-bold currency">{fmt(r.value)}</td>
                      <td><span className={`badge ${STATUS_CFG[r.status]?.cls||'badge-gray'}`}>{STATUS_CFG[r.status]?.label||r.status}</span></td>
                      <td>
                        {['pending','overdue'].includes(r.status) && (
                          <button className="btn btn-success btn-sm" onClick={()=>receive(r.id)}>✓ Receber</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ── Despesas ── */}
      {tab==='expenses' && (
        <div className="card">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <span className="font-semibold text-gray-700 text-sm">Despesas Operacionais</span>
            <button className="btn btn-primary btn-sm" onClick={()=>{setForm({description:'',category:'outros',value:'',expense_date:today(),notes:''});setError('');setModal('expense');}}>+ Nova</button>
          </div>
          <div className="overflow-x-auto">
            <table className="table-auto w-full">
              <thead><tr><th>Data</th><th>Descrição</th><th>Categoria</th><th className="text-right">Valor</th><th></th></tr></thead>
              <tbody>
                {expenses.length===0 && <tr><td colSpan={5} className="text-center py-8 text-gray-400">Nenhuma despesa registrada</td></tr>}
                {expenses.map(e => (
                  <tr key={e.id}>
                    <td className="text-gray-500">{new Date(e.expense_date).toLocaleDateString('pt-BR')}</td>
                    <td className="font-medium">{e.description}</td>
                    <td><span className="badge badge-gray capitalize">{e.category}</span></td>
                    <td className="text-right font-bold currency text-red-500">{fmt(e.value)}</td>
                    <td><button className="btn btn-ghost btn-sm" onClick={()=>delExp(e.id)}>🗑️</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Relatórios ── */}
      {tab==='report' && (
        <div className="space-y-5">
          {/* Filtro de período */}
          <div className="card p-5">
            <div className="flex flex-wrap items-end gap-4">
              <div>
                <label className="label">De</label>
                <input className="input" type="date" value={reportDates.start}
                  onChange={e => setReportDates({...reportDates, start: e.target.value})} />
              </div>
              <div>
                <label className="label">Até</label>
                <input className="input" type="date" value={reportDates.end}
                  onChange={e => setReportDates({...reportDates, end: e.target.value})} />
              </div>
              <button className="btn btn-primary" onClick={loadReports}>Gerar Relatório</button>
            </div>
          </div>

          {profitData && salesData && (
            <>
              {/* Resumo DRE */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label:'Faturamento',     val: fmt(profitData.revenue),       cls:'text-blue-600' },
                  { label:'Custo dos Ovos',  val: fmt(profitData.cogs),           cls:'text-orange-500' },
                  { label:'Lucro Bruto',     val: fmt(profitData.gross_profit),   cls:profitData.gross_profit>=0?'text-green-600':'text-red-500' },
                  { label:'Lucro Líquido',   val: fmt(profitData.net_profit),     cls:profitData.net_profit>=0?'text-green-700':'text-red-600' },
                ].map((s,i) => (
                  <div key={i} className="card p-5">
                    <p className="text-xs text-gray-500 mb-1">{s.label}</p>
                    <p className={`text-xl font-bold currency ${s.cls}`}>{s.val}</p>
                  </div>
                ))}
              </div>

              {/* Fluxo de caixa */}
              {cashData && cashChartData.length > 0 && (
                <div className="card p-5">
                  <h3 className="font-semibold text-gray-700 mb-4 text-sm">💹 Fluxo de Caixa por Dia</h3>
                  <ResponsiveContainer width="100%" height={220}>
                    <AreaChart data={cashChartData} margin={{ top: 4, right: 8, left: -10, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#94a3b8' }} />
                      <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} tickFormatter={v=>`R$${(v/1000).toFixed(0)}k`} />
                      <Tooltip formatter={v=>[fmt(v)]} contentStyle={{ borderRadius:8, border:'1px solid #e2e8f0', fontSize:12 }} />
                      <Legend wrapperStyle={{ fontSize:12 }} />
                      <Area type="monotone" dataKey="receita" name="Receita" stroke="#22c55e" fill="#dcfce7" strokeWidth={2} />
                      <Area type="monotone" dataKey="despesa" name="Despesas" stroke="#ef4444" fill="#fee2e2" strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Produtos mais lucrativos */}
                <div className="card">
                  <div className="px-5 py-4 border-b border-gray-100 font-semibold text-gray-700 text-sm">
                    🏆 Lucro por Produto
                  </div>
                  {profitData.products.length === 0 ? (
                    <div className="flex items-center justify-center h-24 text-gray-400 text-sm">Sem dados no período</div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="table-auto w-full">
                        <thead><tr><th>Produto</th><th className="text-right">Receita</th><th className="text-right">Custo</th><th className="text-right">Lucro</th></tr></thead>
                        <tbody>
                          {profitData.products.map(p => (
                            <tr key={p.name}>
                              <td className="font-medium">{p.name}</td>
                              <td className="text-right currency">{fmt(p.revenue)}</td>
                              <td className="text-right currency text-red-400">{fmt(p.cost)}</td>
                              <td className={`text-right font-bold currency ${parseFloat(p.profit)>=0?'text-green-600':'text-red-500'}`}>{fmt(p.profit)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Vendas por produto (gráfico) */}
                {salesData.by_product.length > 0 && (
                  <div className="card p-5">
                    <h3 className="font-semibold text-gray-700 mb-4 text-sm">📦 Receita por Produto</h3>
                    <ResponsiveContainer width="100%" height={200}>
                      <BarChart data={salesData.by_product.slice(0,6)} layout="vertical"
                        margin={{ top:0, right:16, left:60, bottom:0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis type="number" tick={{ fontSize:10, fill:'#94a3b8' }} tickFormatter={v=>`R$${(v/1000).toFixed(0)}k`} />
                        <YAxis type="category" dataKey="name" tick={{ fontSize:11, fill:'#374151' }} />
                        <Tooltip formatter={v=>[fmt(v),'Receita']} contentStyle={{ borderRadius:8, fontSize:12 }} />
                        <Bar dataKey="revenue" name="Receita" fill="#f97316" radius={[0,4,4,0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </>
          )}

          {!profitData && (
            <div className="card flex items-center justify-center h-40 text-gray-400 text-sm">
              Selecione um período e clique em "Gerar Relatório"
            </div>
          )}
        </div>
      )}

      {/* ── Modais ── */}
      {modal === 'payable' && (
        <div className="modal-overlay" onClick={e=>e.target===e.currentTarget&&setModal(null)}>
          <div className="modal">
            <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-gray-100">
              <h3 className="font-semibold">Nova Conta a Pagar</h3>
              <button className="btn btn-ghost btn-sm" onClick={()=>setModal(null)}>✕</button>
            </div>
            <form onSubmit={savePayable} className="p-6 space-y-4">
              {error && <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-2">{error}</div>}
              <div>
                <label className="label">Fornecedor</label>
                <select className="input" value={form.supplier_id||''} onChange={e=>setForm({...form,supplier_id:e.target.value})}>
                  <option value="">Nenhum</option>
                  {suppliers.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div><label className="label">Descrição *</label><input className="input" required value={form.description||''} onChange={e=>setForm({...form,description:e.target.value})} /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="label">Valor (R$) *</label><input className="input" type="number" step="0.01" min="0.01" required value={form.value||''} onChange={e=>setForm({...form,value:e.target.value})} /></div>
                <div><label className="label">Vencimento *</label><input className="input" type="date" required value={form.due_date||today()} onChange={e=>setForm({...form,due_date:e.target.value})} /></div>
              </div>
              <div className="flex justify-end gap-2"><button type="button" className="btn btn-secondary" onClick={()=>setModal(null)}>Cancelar</button><button type="submit" className="btn btn-primary">Salvar</button></div>
            </form>
          </div>
        </div>
      )}

      {modal === 'receivable' && (
        <div className="modal-overlay" onClick={e=>e.target===e.currentTarget&&setModal(null)}>
          <div className="modal">
            <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-gray-100">
              <h3 className="font-semibold">Nova Conta a Receber</h3>
              <button className="btn btn-ghost btn-sm" onClick={()=>setModal(null)}>✕</button>
            </div>
            <form onSubmit={saveReceivable} className="p-6 space-y-4">
              {error && <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-2">{error}</div>}
              <div>
                <label className="label">Cliente</label>
                <select className="input" value={form.client_id||''} onChange={e=>setForm({...form,client_id:e.target.value})}>
                  <option value="">Nenhum</option>
                  {clients.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div><label className="label">Descrição *</label><input className="input" required value={form.description||''} onChange={e=>setForm({...form,description:e.target.value})} /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="label">Valor (R$) *</label><input className="input" type="number" step="0.01" min="0.01" required value={form.value||''} onChange={e=>setForm({...form,value:e.target.value})} /></div>
                <div><label className="label">Vencimento</label><input className="input" type="date" value={form.due_date||today()} onChange={e=>setForm({...form,due_date:e.target.value})} /></div>
              </div>
              <div className="flex justify-end gap-2"><button type="button" className="btn btn-secondary" onClick={()=>setModal(null)}>Cancelar</button><button type="submit" className="btn btn-primary">Salvar</button></div>
            </form>
          </div>
        </div>
      )}

      {modal === 'expense' && (
        <div className="modal-overlay" onClick={e=>e.target===e.currentTarget&&setModal(null)}>
          <div className="modal">
            <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-gray-100">
              <h3 className="font-semibold">Nova Despesa</h3>
              <button className="btn btn-ghost btn-sm" onClick={()=>setModal(null)}>✕</button>
            </div>
            <form onSubmit={saveExpense} className="p-6 space-y-4">
              {error && <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-2">{error}</div>}
              <div><label className="label">Descrição *</label><input className="input" required value={form.description||''} onChange={e=>setForm({...form,description:e.target.value})} /></div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Categoria</label>
                  <select className="input" value={form.category||'outros'} onChange={e=>setForm({...form,category:e.target.value})}>
                    {EXP_CATS.map(c=><option key={c} value={c} className="capitalize">{c}</option>)}
                  </select>
                </div>
                <div><label className="label">Valor (R$) *</label><input className="input" type="number" step="0.01" min="0.01" required value={form.value||''} onChange={e=>setForm({...form,value:e.target.value})} /></div>
              </div>
              <div><label className="label">Data</label><input className="input" type="date" value={form.expense_date||today()} onChange={e=>setForm({...form,expense_date:e.target.value})} /></div>
              <div className="flex justify-end gap-2"><button type="button" className="btn btn-secondary" onClick={()=>setModal(null)}>Cancelar</button><button type="submit" className="btn btn-primary">Salvar</button></div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
