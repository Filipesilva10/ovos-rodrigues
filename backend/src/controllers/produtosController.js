const prisma = require('../prismaClient')

const listar = async (req, res) => {
  try {
    const produtos = await prisma.produto.findMany({
      where: { ativo: true },
      include: {
        fornecedor: { select: { id: true, nome: true } },
        estoque: true
      },
      orderBy: { nome: 'asc' }
    })
    res.json(produtos)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

const buscar = async (req, res) => {
  try {
    const { id } = req.params
    const produto = await prisma.produto.findUnique({
      where: { id: Number(id) },
      include: { fornecedor: true, estoque: true }
    })
    if (!produto) return res.status(404).json({ error: 'Produto nao encontrado' })
    res.json(produto)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

const criar = async (req, res) => {
  try {
    const { nome, tipo, precoCompra, precoVenda, fornecedorId, unidade, ovosPorUnidade, embalagensPerCaixa, estoqueMinimo } = req.body
    if (!nome || !tipo || precoCompra === undefined || precoVenda === undefined) {
      return res.status(400).json({ error: 'Campos obrigatorios: nome, tipo, precoCompra, precoVenda' })
    }
    const produto = await prisma.produto.create({
      data: {
        nome, tipo,
        precoCompra: Number(precoCompra),
        precoVenda: Number(precoVenda),
        fornecedorId: fornecedorId ? Number(fornecedorId) : null,
        unidade: unidade || 'caixa',
        ovosPorUnidade: ovosPorUnidade ? Number(ovosPorUnidade) : null,
        embalagensPerCaixa: embalagensPerCaixa ? Number(embalagensPerCaixa) : null,
        estoqueMinimo: estoqueMinimo ? Number(estoqueMinimo) : 5,
        estoque: { create: { estoqueNovo: 0, estoqueAntigo: 0, estoqueBalcao: 0 } }
      },
      include: { estoque: true, fornecedor: true }
    })
    res.status(201).json(produto)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

const atualizar = async (req, res) => {
  try {
    const { id } = req.params
    const { nome, tipo, precoCompra, precoVenda, fornecedorId, unidade, ovosPorUnidade, embalagensPerCaixa, estoqueMinimo } = req.body
    const produto = await prisma.produto.update({
      where: { id: Number(id) },
      data: {
        nome, tipo,
        precoCompra: Number(precoCompra),
        precoVenda: Number(precoVenda),
        fornecedorId: fornecedorId ? Number(fornecedorId) : null,
        unidade,
        ovosPorUnidade: ovosPorUnidade ? Number(ovosPorUnidade) : null,
        embalagensPerCaixa: embalagensPerCaixa ? Number(embalagensPerCaixa) : null,
        estoqueMinimo: estoqueMinimo ? Number(estoqueMinimo) : 5
      },
      include: { estoque: true, fornecedor: true }
    })
    res.json(produto)
  } catch (error) {
    if (error.code === 'P2025') return res.status(404).json({ error: 'Produto nao encontrado' })
    res.status(500).json({ error: error.message })
  }
}

const excluir = async (req, res) => {
  try {
    const { id } = req.params
    await prisma.produto.update({ where: { id: Number(id) }, data: { ativo: false } })
    res.json({ message: 'Produto removido com sucesso' })
  } catch (error) {
    if (error.code === 'P2025') return res.status(404).json({ error: 'Produto nao encontrado' })
    res.status(500).json({ error: error.message })
  }
}

module.exports = { listar, buscar, criar, atualizar, excluir }
