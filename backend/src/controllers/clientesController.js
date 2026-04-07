const prisma = require('../prismaClient')

const listar = async (req, res) => {
  try {
    const clientes = await prisma.cliente.findMany({
      where: { ativo: true },
      orderBy: { nome: 'asc' }
    })
    res.json(clientes)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

const buscar = async (req, res) => {
  try {
    const { id } = req.params
    const cliente = await prisma.cliente.findUnique({
      where: { id: Number(id) },
      include: {
        vendas: { orderBy: { data: 'desc' }, take: 10 },
        contasReceber: { where: { status: 'pendente' }, orderBy: { vencimento: 'asc' } }
      }
    })
    if (!cliente) return res.status(404).json({ error: 'Cliente nao encontrado' })
    res.json(cliente)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

const criar = async (req, res) => {
  try {
    const { nome, telefone, endereco, limiteCredito, observacoes } = req.body
    if (!nome) return res.status(400).json({ error: 'Nome e obrigatorio' })
    const cliente = await prisma.cliente.create({
      data: {
        nome, telefone, endereco, observacoes,
        limiteCredito: limiteCredito ? Number(limiteCredito) : 0
      }
    })
    res.status(201).json(cliente)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

const atualizar = async (req, res) => {
  try {
    const { id } = req.params
    const { nome, telefone, endereco, limiteCredito, observacoes } = req.body
    const cliente = await prisma.cliente.update({
      where: { id: Number(id) },
      data: {
        nome, telefone, endereco, observacoes,
        limiteCredito: limiteCredito ? Number(limiteCredito) : 0
      }
    })
    res.json(cliente)
  } catch (error) {
    if (error.code === 'P2025') return res.status(404).json({ error: 'Cliente nao encontrado' })
    res.status(500).json({ error: error.message })
  }
}

const excluir = async (req, res) => {
  try {
    const { id } = req.params
    await prisma.cliente.update({
      where: { id: Number(id) },
      data: { ativo: false }
    })
    res.json({ message: 'Cliente removido com sucesso' })
  } catch (error) {
    if (error.code === 'P2025') return res.status(404).json({ error: 'Cliente nao encontrado' })
    res.status(500).json({ error: error.message })
  }
}

module.exports = { listar, buscar, criar, atualizar, excluir }
