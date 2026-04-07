const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function main() {
  const count = await prisma.fornecedor.count()
  if (count > 0) {
    console.log('Banco de dados ja possui dados. Pulando seed...')
    return
  }

  console.log('Criando fornecedores...')
  const botina = await prisma.fornecedor.create({
    data: {
      nome: 'Botina',
      telefone: '',
      cidade: '',
      observacoes: 'Fornecedor principal de ovos'
    }
  })

  const dionisio = await prisma.fornecedor.create({
    data: {
      nome: 'Dionisio',
      telefone: '',
      cidade: '',
      observacoes: 'Fornecedor de ovos'
    }
  })

  console.log('Criando produtos...')
  const produtos = [
    // Ovos a granel - caixa = 12 cartelas x 30 ovos = 360 ovos
    {
      nome: 'JB',
      tipo: 'granel',
      precoCompra: 45.00,
      precoVenda: 55.00,
      fornecedorId: botina.id,
      unidade: 'caixa',
      ovosPorUnidade: 360,
      estoqueMinimo: 5
    },
    {
      nome: 'EB',
      tipo: 'granel',
      precoCompra: 40.00,
      precoVenda: 50.00,
      fornecedorId: botina.id,
      unidade: 'caixa',
      ovosPorUnidade: 360,
      estoqueMinimo: 5
    },
    {
      nome: 'AB',
      tipo: 'granel',
      precoCompra: 35.00,
      precoVenda: 45.00,
      fornecedorId: dionisio.id,
      unidade: 'caixa',
      ovosPorUnidade: 360,
      estoqueMinimo: 5
    },
    // Embalados c/12 - 1 caixa = 20 embalagens de 12 ovos
    {
      nome: 'PVC-B c/12',
      tipo: 'embalado',
      precoCompra: 2.20,
      precoVenda: 3.50,
      fornecedorId: null,
      unidade: 'embalagem',
      ovosPorUnidade: 12,
      embalagensPerCaixa: 20,
      estoqueMinimo: 20
    },
    {
      nome: 'PVC-V c/12',
      tipo: 'embalado',
      precoCompra: 2.20,
      precoVenda: 3.50,
      fornecedorId: null,
      unidade: 'embalagem',
      ovosPorUnidade: 12,
      embalagensPerCaixa: 20,
      estoqueMinimo: 20
    },
    // Embalados c/20 - 1 caixa = 10 embalagens de 20 ovos
    {
      nome: 'PVC-B c/20',
      tipo: 'embalado',
      precoCompra: 3.50,
      precoVenda: 5.50,
      fornecedorId: null,
      unidade: 'embalagem',
      ovosPorUnidade: 20,
      embalagensPerCaixa: 10,
      estoqueMinimo: 10
    },
    {
      nome: 'PVC-V c/20',
      tipo: 'embalado',
      precoCompra: 3.50,
      precoVenda: 5.50,
      fornecedorId: null,
      unidade: 'embalagem',
      ovosPorUnidade: 20,
      embalagensPerCaixa: 10,
      estoqueMinimo: 10
    },
    // Ovos de codorna
    {
      nome: 'Ovos de Codorna',
      tipo: 'codorna',
      precoCompra: 8.00,
      precoVenda: 12.00,
      fornecedorId: null,
      unidade: 'bandeja',
      ovosPorUnidade: null,
      estoqueMinimo: 5
    }
  ]

  for (const produto of produtos) {
    await prisma.produto.create({
      data: {
        ...produto,
        estoque: {
          create: {
            estoqueNovo: 0,
            estoqueAntigo: 0,
            estoqueBalcao: 0
          }
        }
      }
    })
    console.log(`  Produto criado: ${produto.nome}`)
  }

  console.log('\nSeed concluido com sucesso!')
  console.log(`- ${2} fornecedores criados`)
  console.log(`- ${produtos.length} produtos criados`)
}

main()
  .catch((e) => {
    console.error('Erro no seed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
