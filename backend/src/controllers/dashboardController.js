const prisma = require('../prismaClient')

const getDashboard = async (req, res) => {
  try {
    const hoje = new Date()
    const inicioHoje = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate())
    const fimHoje = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate(), 23, 59, 59)

    const [totalReceber, totalPagar, vendasHoje, produtos, ultimasVendas] = await Promise.all([
      prisma.contaReceber.aggregate({
        where: { status: 'pendente' },
        _sum: { valor: true }
      }),
      prisma.contaPagar.aggregate({
        where: { status: 'pendente' },
        _sum: { valor: true }
      }),
      prisma.venda.aggregate({
        where: { data: { gte: inicioHoje, lte: fimHoje } },
        _sum: { valorTotal: true },
        _count: true
      }),
      prisma.produto.findMany({
        where: { ativo: true },
        include: { estoque: true }
      }),
      prisma.venda.findMany({
        take: 5,
        orderBy: { data: 'desc' },
        include: { cliente: { select: { id: true, nome: true } } }
      })
    ])

    const produtosBaixoEstoque = produtos.filter(p => {
      if (!p.estoque) return false
      const total = Number(p.estoque.estoqueNovo) + Number(p.estoque.estoqueAntigo) + Number(p.estoque.estoqueBalcao)
      return total <= Number(p.estoqueMinimo)
    }).map(p => ({
      id: p.id,
      nome: p.nome,
      tipo: p.tipo,
      estoqueMinimo: Number(p.estoqueMinimo),
      estoqueNovo: Number(p.estoque.estoqueNovo),
      estoqueAntigo: Number(p.estoque.estoqueAntigo),
      estoqueBalcao: Number(p.estoque.estoqueBalcao),
      total: Number(p.estoque.estoqueNovo) + Number(p.estoque.estoqueAntigo) + Number(p.estoque.estoqueBalcao)
    }))

    res.json({
      totalReceber: Number(totalReceber._sum.valor) || 0,
      totalPagar: Number(totalPagar._sum.valor) || 0,
      vendasHoje: {
        total: Number(vendasHoje._sum.valorTotal) || 0,
        quantidade: vendasHoje._count || 0
      },
      produtosBaixoEstoque,
      ultimasVendas
    })
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

module.exports = { getDashboard }
