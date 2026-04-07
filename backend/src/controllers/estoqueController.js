const prisma = require('../prismaClient')

const listar = async (req, res) => {
  try {
    const estoques = await prisma.estoque.findMany({
      include: {
        produto: {
          where: { ativo: true },
          include: { fornecedor: { select: { id: true, nome: true } } }
        }
      },
      orderBy: { produto: { nome: 'asc' } }
    })
    res.json(estoques.filter(e => e.produto))
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

const entrada = async (req, res) => {
  try {
    const { fornecedorId, produtoId, quantidade, precoCompra, data, observacoes } = req.body
    if (!fornecedorId || !produtoId || !quantidade || !precoCompra) {
      return res.status(400).json({ error: 'Campos obrigatorios: fornecedorId, produtoId, quantidade, precoCompra' })
    }

    const result = await prisma.$transaction([
      prisma.entradaEstoque.create({
        data: {
          fornecedorId: Number(fornecedorId),
          produtoId: Number(produtoId),
          quantidade: Number(quantidade),
          precoCompra: Number(precoCompra),
          data: data ? new Date(data) : new Date(),
          observacoes
        }
      }),
      prisma.estoque.update({
        where: { produtoId: Number(produtoId) },
        data: { estoqueNovo: { increment: Number(quantidade) } }
      })
    ])

    res.status(201).json({ entrada: result[0], estoque: result[1] })
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

const movimentar = async (req, res) => {
  try {
    const { produtoId, tipo, quantidade, observacoes } = req.body
    if (!produtoId || !tipo || !quantidade) {
      return res.status(400).json({ error: 'Campos obrigatorios: produtoId, tipo, quantidade' })
    }

    const tiposValidos = ['novo_para_antigo', 'novo_para_balcao', 'antigo_para_balcao']
    if (!tiposValidos.includes(tipo)) {
      return res.status(400).json({ error: 'Tipo invalido. Use: ' + tiposValidos.join(', ') })
    }

    const qtd = Number(quantidade)
    const estoque = await prisma.estoque.findUnique({ where: { produtoId: Number(produtoId) } })
    if (!estoque) return res.status(404).json({ error: 'Estoque nao encontrado' })

    if ((tipo === 'novo_para_antigo' || tipo === 'novo_para_balcao') && Number(estoque.estoqueNovo) < qtd) {
      return res.status(400).json({ error: 'Quantidade insuficiente no estoque novo' })
    }
    if (tipo === 'antigo_para_balcao' && Number(estoque.estoqueAntigo) < qtd) {
      return res.status(400).json({ error: 'Quantidade insuficiente no estoque antigo' })
    }

    let estoqueUpdate = {}
    if (tipo === 'novo_para_antigo') {
      estoqueUpdate = { estoqueNovo: { decrement: qtd }, estoqueAntigo: { increment: qtd } }
    } else if (tipo === 'novo_para_balcao') {
      estoqueUpdate = { estoqueNovo: { decrement: qtd }, estoqueBalcao: { increment: qtd } }
    } else if (tipo === 'antigo_para_balcao') {
      estoqueUpdate = { estoqueAntigo: { decrement: qtd }, estoqueBalcao: { increment: qtd } }
    }

    const result = await prisma.$transaction([
      prisma.movimentacaoEstoque.create({
        data: { produtoId: Number(produtoId), tipo, quantidade: qtd, observacoes }
      }),
      prisma.estoque.update({
        where: { produtoId: Number(produtoId) },
        data: estoqueUpdate
      })
    ])

    res.status(201).json({ movimentacao: result[0], estoque: result[1] })
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

const historicoMovimentacoes = async (req, res) => {
  try {
    const { produtoId, dataInicio, dataFim } = req.query
    const where = {}
    if (produtoId) where.produtoId = Number(produtoId)
    if (dataInicio || dataFim) {
      where.data = {}
      if (dataInicio) where.data.gte = new Date(dataInicio)
      if (dataFim) where.data.lte = new Date(dataFim + 'T23:59:59')
    }
    const movimentacoes = await prisma.movimentacaoEstoque.findMany({
      where,
      include: { produto: { select: { id: true, nome: true } } },
      orderBy: { data: 'desc' },
      take: 100
    })
    res.json(movimentacoes)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

const historicoEntradas = async (req, res) => {
  try {
    const { produtoId, fornecedorId, dataInicio, dataFim } = req.query
    const where = {}
    if (produtoId) where.produtoId = Number(produtoId)
    if (fornecedorId) where.fornecedorId = Number(fornecedorId)
    if (dataInicio || dataFim) {
      where.data = {}
      if (dataInicio) where.data.gte = new Date(dataInicio)
      if (dataFim) where.data.lte = new Date(dataFim + 'T23:59:59')
    }
    const entradas = await prisma.entradaEstoque.findMany({
      where,
      include: {
        produto: { select: { id: true, nome: true } },
        fornecedor: { select: { id: true, nome: true } }
      },
      orderBy: { data: 'desc' },
      take: 100
    })
    res.json(entradas)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

module.exports = { listar, entrada, movimentar, historicoMovimentacoes, historicoEntradas }
