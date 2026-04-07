const prisma = require('../prismaClient')

const listar = async (req, res) => {
  try {
    const { clienteId, status, dataInicio, dataFim } = req.query
    const where = {}
    if (clienteId) where.clienteId = Number(clienteId)
    if (status) where.status = status
    if (dataInicio || dataFim) {
      where.data = {}
      if (dataInicio) where.data.gte = new Date(dataInicio)
      if (dataFim) where.data.lte = new Date(dataFim + 'T23:59:59')
    }
    const vendas = await prisma.venda.findMany({
      where,
      include: {
        cliente: { select: { id: true, nome: true } },
        itens: { include: { produto: { select: { id: true, nome: true, unidade: true } } } }
      },
      orderBy: { data: 'desc' }
    })
    res.json(vendas)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

const buscar = async (req, res) => {
  try {
    const { id } = req.params
    const venda = await prisma.venda.findUnique({
      where: { id: Number(id) },
      include: {
        cliente: true,
        itens: { include: { produto: true } },
        contaReceber: true
      }
    })
    if (!venda) return res.status(404).json({ error: 'Venda nao encontrada' })
    res.json(venda)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

const criar = async (req, res) => {
  try {
    const { clienteId, data, itens, formaPagamento, observacoes } = req.body
    if (!clienteId || !itens || itens.length === 0) {
      return res.status(400).json({ error: 'Campos obrigatorios: clienteId, itens' })
    }

    let valorTotal = 0
    for (const item of itens) {
      valorTotal += Number(item.quantidade) * Number(item.valorUnit)
    }

    // Check stock
    for (const item of itens) {
      const estoque = await prisma.estoque.findUnique({ where: { produtoId: Number(item.produtoId) } })
      if (!estoque) return res.status(400).json({ error: `Estoque nao encontrado para produto ${item.produtoId}` })
      const total = Number(estoque.estoqueNovo) + Number(estoque.estoqueAntigo) + Number(estoque.estoqueBalcao)
      if (total < Number(item.quantidade)) {
        const prod = await prisma.produto.findUnique({ where: { id: Number(item.produtoId) } })
        return res.status(400).json({ error: `Estoque insuficiente para ${prod ? prod.nome : 'produto ' + item.produtoId}` })
      }
    }

    const status = formaPagamento === 'fiado' ? 'pendente' : 'pago'

    const venda = await prisma.$transaction(async (tx) => {
      const novaVenda = await tx.venda.create({
        data: {
          clienteId: Number(clienteId),
          data: data ? new Date(data) : new Date(),
          valorTotal,
          formaPagamento: formaPagamento || 'dinheiro',
          status,
          observacoes,
          itens: {
            create: itens.map(item => ({
              produtoId: Number(item.produtoId),
              quantidade: Number(item.quantidade),
              valorUnit: Number(item.valorUnit),
              valorTotal: Number(item.quantidade) * Number(item.valorUnit)
            }))
          }
        },
        include: {
          itens: { include: { produto: true } },
          cliente: true
        }
      })

      // Deduct stock: balcao first, then antigo, then novo
      for (const item of itens) {
        const estoque = await tx.estoque.findUnique({ where: { produtoId: Number(item.produtoId) } })
        let qtd = Number(item.quantidade)

        const balcaoDesc = Math.min(qtd, Number(estoque.estoqueBalcao))
        qtd -= balcaoDesc
        const antigoDesc = Math.min(qtd, Number(estoque.estoqueAntigo))
        qtd -= antigoDesc
        const novoDesc = Math.min(qtd, Number(estoque.estoqueNovo))

        await tx.estoque.update({
          where: { produtoId: Number(item.produtoId) },
          data: {
            estoqueBalcao: { decrement: balcaoDesc },
            estoqueAntigo: { decrement: antigoDesc },
            estoqueNovo: { decrement: novoDesc }
          }
        })
      }

      if (formaPagamento === 'fiado') {
        const vencimento = new Date()
        vencimento.setDate(vencimento.getDate() + 30)
        await tx.contaReceber.create({
          data: {
            clienteId: Number(clienteId),
            vendaId: novaVenda.id,
            descricao: `Venda #${novaVenda.id}`,
            valor: valorTotal,
            vencimento,
            status: 'pendente'
          }
        })
      }

      return novaVenda
    })

    res.status(201).json(venda)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

const pagar = async (req, res) => {
  try {
    const { id } = req.params
    const venda = await prisma.$transaction(async (tx) => {
      const updated = await tx.venda.update({
        where: { id: Number(id) },
        data: { status: 'pago' }
      })
      await tx.contaReceber.updateMany({
        where: { vendaId: Number(id) },
        data: { status: 'recebido', dataRecebimento: new Date() }
      })
      return updated
    })
    res.json(venda)
  } catch (error) {
    if (error.code === 'P2025') return res.status(404).json({ error: 'Venda nao encontrada' })
    res.status(500).json({ error: error.message })
  }
}

module.exports = { listar, buscar, criar, pagar }
