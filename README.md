# 🥚 Ovos Rodrigues — Sistema ERP

Mini ERP para gestão da empresa de ovos: estoque, vendas, clientes, fornecedores e financeiro.

---

## Requisitos

- Node.js 18+
- PostgreSQL 14+

---

## Configuração e Instalação

### 1. Banco de Dados (PostgreSQL)

```sql
CREATE DATABASE ovos_rodrigues;
```

Depois execute:
```bash
psql -U postgres -d ovos_rodrigues -f backend/migrations/001_schema.sql
psql -U postgres -d ovos_rodrigues -f backend/seeds/initial_data.sql
```

### 2. Backend

```bash
cd backend
cp .env.example .env
# Edite o .env com suas credenciais do PostgreSQL
npm install
npm run dev
```

O servidor sobe em: http://localhost:3001

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

O app abre em: http://localhost:3000

---

## Estrutura do Projeto

```
ovos-rodrigues/
├── backend/
│   ├── src/
│   │   ├── app.js                   # Servidor Express
│   │   ├── config/database.js       # Pool PostgreSQL
│   │   ├── routes/                  # Rotas REST
│   │   │   ├── suppliers.js
│   │   │   ├── clients.js
│   │   │   ├── products.js
│   │   │   ├── stock.js
│   │   │   ├── sales.js
│   │   │   ├── financial.js
│   │   │   └── dashboard.js
│   │   ├── controllers/             # Lógica de negócio
│   │   │   ├── suppliersController.js
│   │   │   ├── clientsController.js
│   │   │   ├── productsController.js
│   │   │   ├── stockController.js
│   │   │   ├── salesController.js
│   │   │   ├── financialController.js
│   │   │   └── dashboardController.js
│   │   └── middleware/errorHandler.js
│   ├── migrations/001_schema.sql    # Estrutura das tabelas
│   └── seeds/initial_data.sql      # Dados iniciais (fornecedores + produtos)
│
└── frontend/
    └── src/
        ├── pages/                   # Páginas do sistema
        │   ├── Dashboard.jsx
        │   ├── Suppliers.jsx
        │   ├── Clients.jsx
        │   ├── Products.jsx
        │   ├── Stock.jsx
        │   ├── Sales.jsx
        │   └── Financial.jsx
        ├── components/Layout/       # Layout (sidebar + header)
        ├── services/api.js          # Chamadas à API
        └── index.css                # Estilos globais
```

---

## Funcionalidades

| Módulo       | Funcionalidades |
|--------------|-----------------|
| Dashboard    | Resumo do dia, estoque, últimas vendas, alertas |
| Fornecedores | CRUD completo (Botina, Dionisio, etc.) |
| Clientes     | CRUD, limite de crédito, saldo devedor |
| Produtos     | JB, EB, AB, PVC-B/V c/12 e c/20, Codorna |
| Estoque      | Estoque Novo / Antigo / Balcão, entradas, movimentações |
| Vendas       | PDV simples, multiplos itens, venda fiada automática |
| Financeiro   | Contas a pagar/receber, relatório de vendas |

---

## Regras de Negócio

### Ovos a Granel (JB, EB, AB)
- 1 caixa = 12 cartelas × 30 ovos = **360 ovos**

### Embalados c/12 (PVC-B/V c/12)
- 1 caixa = **20 embalagens** × 12 ovos

### Embalados c/20 (PVC-B/V c/20)
- 1 caixa = **10 embalagens** × 20 ovos

### Fiado
- Venda no fiado → gera automaticamente uma **conta a receber**
- Saldo do cliente é atualizado ao registrar a venda
- Ao marcar recebido, o saldo é zerado

### Entrada de Estoque
- Ao registrar entrada com valor > 0, gera automaticamente uma **conta a pagar**

---

## API REST

| Método | Endpoint | Descrição |
|--------|----------|-----------|
| GET    | /api/dashboard | Resumo geral |
| CRUD   | /api/suppliers | Fornecedores |
| CRUD   | /api/clients | Clientes |
| CRUD   | /api/products | Produtos |
| GET    | /api/stock | Estoque atual |
| POST   | /api/stock/entry | Entrada de estoque |
| POST   | /api/stock/move | Movimentação |
| CRUD   | /api/sales | Vendas |
| GET/POST | /api/financial/payable | Contas a pagar |
| GET/POST | /api/financial/receivable | Contas a receber |
| GET    | /api/financial/report/sales | Relatório de vendas |
