const prisma = require('../prismaClient')

const listarContasPagar = async (req, res) => {
  try {
    const { status } = req.query
    const where = status ? { status } : {}
    const contas = await prisma.contaPagar.findMany({
      where,
      include: { fornecedor: { select: { id: true, nome: true } } },
      orderBy: { vencimento: 'asc' }
    })
    res.json(contas)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

const criarContaPagar = async (req, res) => {
  try {
    const { fornecedorId, descricao, valor, vencimento, observacoes } = req.body
    if (!fornecedorId || !descricao || !valor || !vencimento) {
      return res.status(400).json({ error: 'Campos obrigatorios: fornecedorId, descricao, valor, vencimento' })
    }
    const conta = await prisma.contaPagar.create({
      data: {
        fornecedorId: Number(fornecedorId),
        descricao,
        valor: Number(valor),
        vencimento: new Date(vencimento),
        observacoes
      },
      include: { fornecedor: true }
    })
    res.status(201).json(conta)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

const pagarConta = async (req, res) => {
  try {
    const { id } = req.params
    const conta = await prisma.contaPagar.update({
      where: { id: Number(id) },
      data: { status: 'pago', dataPagamento: new Date() }
    })
    res.json(conta)
  } catch (error) {
    if (error.code === 'P2025') return res.status(404).json({ error: 'Conta nao encontrada' })
    res.status(500).json({ error: error.message })
  }
}

const listarContasReceber = async (req, res) => {
  try {
    const { status } = req.query
    const where = status ? { status } : {}
    const contas = await prisma.contaReceber.findMany({
      where,
      include: {
        cliente: { select: { id: true, nome: true } },
        venda: { select: { id: true, data: true } }
      },
      orderBy: { vencimento: 'asc' }
    })
    res.json(contas)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

const criarContaReceber = async (req, res) => {
  try {
    const { clienteId, descricao, valor, vencimento, observacoes } = req.body
    if (!clienteId || !descricao || !valor || !vencimento) {
      return res.status(400).json({ error: 'Campos obrigatorios: clienteId, descricao, valor, vencimento' })
    }
    const conta = await prisma.contaReceber.create({
      data: {
        clienteId: Number(clienteId),
        descricao,
        valor: Number(valor),
        vencimento: new Date(vencimento),
        observacoes
      },
      include: { cliente: true }
    })
    res.status(201).json(conta)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

const receberConta = async (req, res) => {
  try {
    const { id } = req.params
    const conta = await prisma.contaReceber.update({
      where: { id: Number(id) },
      data: { status: 'recebido', dataRecebimento: new Date() }
    })
    res.json(conta)
  } catch (error) {
    if (error.code === 'P2025') return res.status(404).json({ error: 'Conta nao encontrada' })
    res.status(500).json({ error: error.message })
  }
}

const relatorioVendas = async (req, res) => {
  try {
    const { dataInicio, dataFim } = req.query
    const where = {}
    if (dataInicio || dataFim) {
      where.data = {}
      if (dataInicio) where.data.gte = new Date(dataInicio)
      if (dataFim) where.data.lte = new Date(dataFim + 'T23:59:59')
    }
    const vendas = await prisma.venda.findMany({
      where,
      include: {
        cliente: { select: { id: true, nome: true } },
        itens: { include: { produto: { select: { id: true, nome: true } } } }
      },
      orderBy: { data: 'desc' }
    })
    const totalVendas = vendas.reduce((s, v) => s + Number(v.valorTotal), 0)
    const totalPago = vendas.filter(v => v.status === 'pago').reduce((s, v) => s + Number(v.valorTotal), 0)
    const totalPendente = vendas.filter(v => v.status === 'pendente').reduce((s, v) => s + Number(v.valorTotal), 0)
    res.json({ vendas, totalVendas, totalPago, totalPendente, quantidade: vendas.length })
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

const relatorioLucro = async (req, res) => {
  try {
    const { dataInicio, dataFim } = req.query
    const vendaWhere = {}
    if (dataInicio || dataFim) {
      vendaWhere.data = {}
      if (dataInicio) vendaWhere.data.gte = new Date(dataInicio)
      if (dataFim) vendaWhere.data.lte = new Date(dataFim + 'T23:59:59')
    }

    const itensVenda = await prisma.itemVenda.findMany({
      where: { venda: vendaWhere },
      include: { produto: true, venda: { select: { data: true, status: true } } }
    })

    let receita = 0
    let custo = 0
    const produtoMap = {}

    for (const item of itensVenda) {
      const rec = Number(item.valorTotal)
      const cst = Number(item.produto.precoCompra) * Number(item.quantidade)
      receita += rec
      custo += cst
      if (!produtoMap[item.produto.nome]) {
        produtoMap[item.produto.nome] = { receita: 0, custo: 0, quantidade: 0 }
      }
      produtoMap[item.produto.nome].receita += rec
      produtoMap[item.produto.nome].custo += cst
      produtoMap[item.produto.nome].quantidade += Number(item.quantidade)
    }

    const lucro = receita - custo
    const margem = receita > 0 ? ((lucro / receita) * 100).toFixed(2) : 0

    const produtosMaisVendidos = Object.entries(produtoMap)
      .map(([nome, d]) => ({ nome, ...d, lucro: d.receita - d.custo }))
      .sort((a, b) => b.quantidade - a.quantidade)

    res.json({ receita, custo, lucro, margem: Number(margem), produtosMaisVendidos })
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

module.exports = {
  listarContasPagar, criarContaPagar, pagarConta,
  listarContasReceber, criarContaReceber, receberConta,
  relatorioVendas, relatorioLucro
}
