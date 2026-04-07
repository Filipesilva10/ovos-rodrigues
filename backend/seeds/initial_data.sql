-- ============================================
-- Dados Iniciais - Ovos Rodrigues
-- ============================================

-- Fornecedores
INSERT INTO suppliers (name, phone, city, notes) VALUES
  ('Botina',   NULL, NULL, 'Fornecedor de ovos'),
  ('Dionisio', NULL, NULL, 'Fornecedor de ovos')
ON CONFLICT DO NOTHING;

-- Produtos base
-- Granel: 1 caixa = 12 cartelas x 30 ovos = 360 ovos
-- PVC c/12: 1 caixa = 20 embalagens x 12 ovos
-- PVC c/20: 1 caixa = 10 embalagens x 20 ovos
INSERT INTO products (name, product_type, purchase_price, sale_price, packages_per_box, eggs_per_package, unit) VALUES
  ('JB',             'granel',   0.00, 0.00, NULL, NULL, 'caixa'),
  ('EB',             'granel',   0.00, 0.00, NULL, NULL, 'caixa'),
  ('AB',             'granel',   0.00, 0.00, NULL, NULL, 'caixa'),
  ('PVC-B c/12',     'embalado', 0.00, 0.00, 20,   12,   'embalagem'),
  ('PVC-V c/12',     'embalado', 0.00, 0.00, 20,   12,   'embalagem'),
  ('PVC-B c/20',     'embalado', 0.00, 0.00, 10,   20,   'embalagem'),
  ('PVC-V c/20',     'embalado', 0.00, 0.00, 10,   20,   'embalagem'),
  ('Ovos de Codorna','codorna',  0.00, 0.00, NULL, NULL,  'caixa')
ON CONFLICT DO NOTHING;

-- Criar registros de estoque zerados para todos os produtos
INSERT INTO stock (product_id, qty_new, qty_old, qty_counter)
SELECT id, 0, 0, 0 FROM products
ON CONFLICT (product_id) DO NOTHING;
