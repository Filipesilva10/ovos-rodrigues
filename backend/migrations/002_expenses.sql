-- ============================================
-- Migration 002 — Tabela de Despesas
-- ============================================

CREATE TABLE IF NOT EXISTS expenses (
    id          SERIAL PRIMARY KEY,
    description VARCHAR(200) NOT NULL,
    category    VARCHAR(50) DEFAULT 'outros'
                CHECK (category IN ('frete','embalagem','combustivel','salario','aluguel','outros')),
    value       DECIMAL(10,2) NOT NULL,
    expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
    notes       TEXT,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(expense_date);
CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses(category);
