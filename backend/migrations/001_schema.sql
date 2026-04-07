-- ============================================
-- ERP Ovos Rodrigues - Schema do Banco de Dados
-- ============================================

-- Fornecedores
CREATE TABLE IF NOT EXISTS suppliers (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(100) NOT NULL,
    phone       VARCHAR(20),
    city        VARCHAR(100),
    notes       TEXT,
    active      BOOLEAN DEFAULT TRUE,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Clientes
CREATE TABLE IF NOT EXISTS clients (
    id              SERIAL PRIMARY KEY,
    name            VARCHAR(100) NOT NULL,
    phone           VARCHAR(20),
    address         TEXT,
    credit_limit    DECIMAL(10,2) DEFAULT 0.00,
    current_balance DECIMAL(10,2) DEFAULT 0.00,
    notes           TEXT,
    active          BOOLEAN DEFAULT TRUE,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Produtos
-- Tipos: 'granel' (JB, EB, AB - vendidos por caixa/cartela)
--        'embalado' (PVC-B c/12, PVC-V c/12, PVC-B c/20, PVC-V c/20)
--        'codorna'
--
-- Regras de embalagem:
--   c/12: 1 caixa = 20 embalagens (12 ovos cada = 240 ovos)
--   c/20: 1 caixa = 10 embalagens (20 ovos cada = 200 ovos)
--   granel: 1 caixa = 12 cartelas x 30 ovos = 360 ovos
CREATE TABLE IF NOT EXISTS products (
    id                  SERIAL PRIMARY KEY,
    name                VARCHAR(100) NOT NULL,
    product_type        VARCHAR(20)  NOT NULL CHECK (product_type IN ('granel', 'embalado', 'codorna')),
    purchase_price      DECIMAL(10,2) DEFAULT 0.00,
    sale_price          DECIMAL(10,2) DEFAULT 0.00,
    supplier_id         INTEGER REFERENCES suppliers(id) ON DELETE SET NULL,
    packages_per_box    INTEGER,   -- 20 p/ c/12 | 10 p/ c/20 | NULL p/ granel
    eggs_per_package    INTEGER,   -- 12 ou 20   | NULL p/ granel
    unit                VARCHAR(20) DEFAULT 'caixa',
    active              BOOLEAN DEFAULT TRUE,
    created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Estoque por produto (3 localizações)
CREATE TABLE IF NOT EXISTS stock (
    id              SERIAL PRIMARY KEY,
    product_id      INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    qty_new         DECIMAL(10,3) DEFAULT 0,   -- Estoque Novo
    qty_old         DECIMAL(10,3) DEFAULT 0,   -- Estoque Antigo
    qty_counter     DECIMAL(10,3) DEFAULT 0,   -- Estoque Balcão
    updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(product_id)
);

-- Entradas de estoque (compras de fornecedores)
CREATE TABLE IF NOT EXISTS stock_entries (
    id              SERIAL PRIMARY KEY,
    supplier_id     INTEGER REFERENCES suppliers(id) ON DELETE SET NULL,
    product_id      INTEGER NOT NULL REFERENCES products(id),
    quantity        DECIMAL(10,3) NOT NULL,
    unit            VARCHAR(20) DEFAULT 'caixa',
    purchase_price  DECIMAL(10,2) NOT NULL DEFAULT 0,
    total_value     DECIMAL(10,2) NOT NULL DEFAULT 0,
    entry_date      DATE NOT NULL DEFAULT CURRENT_DATE,
    destination     VARCHAR(20) DEFAULT 'new' CHECK (destination IN ('new', 'old', 'counter')),
    notes           TEXT,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Movimentações de estoque
CREATE TABLE IF NOT EXISTS stock_movements (
    id              SERIAL PRIMARY KEY,
    product_id      INTEGER NOT NULL REFERENCES products(id),
    from_location   VARCHAR(20) NOT NULL CHECK (from_location IN ('new', 'old', 'counter', 'entry')),
    to_location     VARCHAR(20) NOT NULL CHECK (to_location IN ('new', 'old', 'counter', 'sold', 'loss')),
    quantity        DECIMAL(10,3) NOT NULL,
    movement_date   DATE NOT NULL DEFAULT CURRENT_DATE,
    reason          VARCHAR(100),
    notes           TEXT,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Vendas
CREATE TABLE IF NOT EXISTS sales (
    id              SERIAL PRIMARY KEY,
    client_id       INTEGER REFERENCES clients(id) ON DELETE SET NULL,
    sale_date       DATE NOT NULL DEFAULT CURRENT_DATE,
    subtotal        DECIMAL(10,2) NOT NULL DEFAULT 0,
    discount        DECIMAL(10,2) DEFAULT 0,
    total_value     DECIMAL(10,2) NOT NULL DEFAULT 0,
    payment_method  VARCHAR(30) DEFAULT 'dinheiro'
                    CHECK (payment_method IN ('dinheiro','pix','fiado','cartao_debito','cartao_credito')),
    status          VARCHAR(20) DEFAULT 'completed'
                    CHECK (status IN ('completed','cancelled','pending')),
    notes           TEXT,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Itens de cada venda
CREATE TABLE IF NOT EXISTS sale_items (
    id              SERIAL PRIMARY KEY,
    sale_id         INTEGER NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
    product_id      INTEGER NOT NULL REFERENCES products(id),
    quantity        DECIMAL(10,3) NOT NULL,
    unit            VARCHAR(20) NOT NULL,
    unit_price      DECIMAL(10,2) NOT NULL,
    total_price     DECIMAL(10,2) NOT NULL,
    stock_source    VARCHAR(20) DEFAULT 'counter'
                    CHECK (stock_source IN ('new','old','counter'))
);

-- Contas a Pagar (fornecedores)
CREATE TABLE IF NOT EXISTS accounts_payable (
    id              SERIAL PRIMARY KEY,
    supplier_id     INTEGER REFERENCES suppliers(id) ON DELETE SET NULL,
    description     VARCHAR(200) NOT NULL,
    value           DECIMAL(10,2) NOT NULL,
    due_date        DATE NOT NULL,
    paid_date       DATE,
    status          VARCHAR(20) DEFAULT 'pending'
                    CHECK (status IN ('pending','paid','overdue','cancelled')),
    stock_entry_id  INTEGER REFERENCES stock_entries(id) ON DELETE SET NULL,
    notes           TEXT,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Contas a Receber (clientes)
CREATE TABLE IF NOT EXISTS accounts_receivable (
    id              SERIAL PRIMARY KEY,
    client_id       INTEGER REFERENCES clients(id) ON DELETE SET NULL,
    description     VARCHAR(200) NOT NULL,
    value           DECIMAL(10,2) NOT NULL,
    due_date        DATE,
    received_date   DATE,
    status          VARCHAR(20) DEFAULT 'pending'
                    CHECK (status IN ('pending','received','overdue','cancelled')),
    sale_id         INTEGER REFERENCES sales(id) ON DELETE SET NULL,
    notes           TEXT,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- Índices para performance
-- ============================================
CREATE INDEX IF NOT EXISTS idx_stock_product       ON stock(product_id);
CREATE INDEX IF NOT EXISTS idx_entries_date        ON stock_entries(entry_date);
CREATE INDEX IF NOT EXISTS idx_entries_supplier    ON stock_entries(supplier_id);
CREATE INDEX IF NOT EXISTS idx_sales_date          ON sales(sale_date);
CREATE INDEX IF NOT EXISTS idx_sales_client        ON sales(client_id);
CREATE INDEX IF NOT EXISTS idx_sale_items_sale     ON sale_items(sale_id);
CREATE INDEX IF NOT EXISTS idx_movements_product   ON stock_movements(product_id);
CREATE INDEX IF NOT EXISTS idx_payable_status      ON accounts_payable(status);
CREATE INDEX IF NOT EXISTS idx_payable_due         ON accounts_payable(due_date);
CREATE INDEX IF NOT EXISTS idx_receivable_status   ON accounts_receivable(status);
CREATE INDEX IF NOT EXISTS idx_receivable_due      ON accounts_receivable(due_date);
