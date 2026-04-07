const prisma = require('../prismaClient')

const listar = async (req, res) => {
  try {
    const fornecedores = await prisma.fornecedor.findMany({
      where: { ativo: true },
      orderBy: { nome: 'asc' }
    })
    res.json(fornecedores)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

const buscar = async (req, res) => {
  try {
    const { id } = req.params
    const fornecedor = await prisma.fornecedor.findUnique({
      where: { id: Number(id) },
      include: {
        produtos: { where: { ativo: true }, select: { id: true, nome: true, tipo: true } },
        contasPagar: { where: { status: 'pendente' }, orderBy: { vencimento: 'asc' } }
      }
    })
    if (!fornecedor) return res.status(404).json({ error: 'Fornecedor nao encontrado' })
    res.json(fornecedor)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

const criar = async (req, res) => {
  try {
    const { nome, telefone, cidade, observacoes } = req.body
    if (!nome) return res.status(400).json({ error: 'Nome e obrigatorio' })
    const fornecedor = await prisma.fornecedor.create({
      data: { nome, telefone, cidade, observacoes }
    })
    res.status(201).json(fornecedor)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

const atualizar = async (req, res) => {
  try {
    const { id } = req.params
    const { nome, telefone, cidade, observacoes } = req.body
    const fornecedor = await prisma.fornecedor.update({
      where: { id: Number(id) },
      data: { nome, telefone, cidade, observacoes }
    })
    res.json(fornecedor)
  } catch (error) {
    if (error.code === 'P2025') return res.status(404).json({ error: 'Fornecedor nao encontrado' })
    res.status(500).json({ error: error.message })
  }
}

const excluir = async (req, res) => {
  try {
    const { id } = req.params
    await prisma.fornecedor.update({
      where: { id: Number(id) },
      data: { ativo: false }
    })
    res.json({ message: 'Fornecedor removido com sucesso' })
  } catch (error) {
    if (error.code === 'P2025') return res.status(404).json({ error: 'Fornecedor nao encontrado' })
    res.status(500).json({ error: error.message })
  }
}

module.exports = { listar, buscar, criar, atualizar, excluir }
