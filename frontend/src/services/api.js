import axios from 'axios'

const api = axios.create({ baseURL: '/api' })

api.interceptors.response.use(
  res => res,
  err => {
    const msg = err.response?.data?.error || err.message || 'Erro desconhecido'
    return Promise.reject(new Error(msg))
  }
)

// Fornecedores
export const getFornecedores = () => api.get('/fornecedores')
export const createFornecedor = (data) => api.post('/fornecedores', data)
export const updateFornecedor = (id, data) => api.put(`/fornecedores/${id}`, data)
export const deleteFornecedor = (id) => api.delete(`/fornecedores/${id}`)

// Clientes
export const getClientes = () => api.get('/clientes')
export const createCliente = (data) => api.post('/clientes', data)
export const updateCliente = (id, data) => api.put(`/clientes/${id}`, data)
export const deleteCliente = (id) => api.delete(`/clientes/${id}`)

// Produtos
export const getProdutos = () => api.get('/produtos')
export const createProduto = (data) => api.post('/produtos', data)
export const updateProduto = (id, data) => api.put(`/produtos/${id}`, data)
export const deleteProduto = (id) => api.delete(`/produtos/${id}`)

// Estoque
export const getEstoque = () => api.get('/estoque')
export const entradaEstoque = (data) => api.post('/estoque/entrada', data)
export const movimentarEstoque = (data) => api.post('/estoque/movimentar', data)
export const getHistoricoMovimentacoes = (params) => api.get('/estoque/historico/movimentacoes', { params })
export const getHistoricoEntradas = (params) => api.get('/estoque/historico/entradas', { params })

// Vendas
export const getVendas = (params) => api.get('/vendas', { params })
export const createVenda = (data) => api.post('/vendas', data)
export const pagarVenda = (id) => api.put(`/vendas/${id}/pagar`)

// Financeiro
export const getContasPagar = (params) => api.get('/financeiro/contas-pagar', { params })
export const createContaPagar = (data) => api.post('/financeiro/contas-pagar', data)
export const pagarConta = (id) => api.put(`/financeiro/contas-pagar/${id}/pagar`)
export const getContasReceber = (params) => api.get('/financeiro/contas-receber', { params })
export const createContaReceber = (data) => api.post('/financeiro/contas-receber', data)
export const receberConta = (id) => api.put(`/financeiro/contas-receber/${id}/receber`)
export const getRelatorioVendas = (params) => api.get('/financeiro/relatorios/vendas', { params })
export const getRelatorioLucro = (params) => api.get('/financeiro/relatorios/lucro', { params })

// Dashboard
export const getDashboard = () => api.get('/dashboard')

export default api
