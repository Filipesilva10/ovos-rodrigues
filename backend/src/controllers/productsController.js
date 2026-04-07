const db = require('../config/database');

const getAll = async (req, res, next) => {
  try {
    const result = await db.query(
      `SELECT p.*, s.name AS supplier_name
       FROM products p
       LEFT JOIN suppliers s ON s.id = p.supplier_id
       WHERE p.active = TRUE
       ORDER BY p.product_type, p.name`
    );
    res.json(result.rows);
  } catch (err) { next(err); }
};

const getById = async (req, res, next) => {
  try {
    const result = await db.query(
      `SELECT p.*, s.name AS supplier_name
       FROM products p
       LEFT JOIN suppliers s ON s.id = p.supplier_id
       WHERE p.id = $1`,
      [req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Produto não encontrado.' });
    res.json(result.rows[0]);
  } catch (err) { next(err); }
};

const create = async (req, res, next) => {
  const client = await db.pool.connect();
  try {
    const { name, product_type, purchase_price, sale_price, supplier_id,
            packages_per_box, eggs_per_package, unit } = req.body;

    if (!name || !product_type) {
      return res.status(400).json({ error: 'Nome e tipo são obrigatórios.' });
    }

    await client.query('BEGIN');

    const result = await client.query(
      `INSERT INTO products
         (name, product_type, purchase_price, sale_price, supplier_id,
          packages_per_box, eggs_per_package, unit)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [name, product_type, purchase_price || 0, sale_price || 0,
       supplier_id || null, packages_per_box || null,
       eggs_per_package || null, unit || 'caixa']
    );

    const product = result.rows[0];

    // Criar registro de estoque zerado automaticamente
    await client.query(
      'INSERT INTO stock (product_id) VALUES ($1) ON CONFLICT DO NOTHING',
      [product.id]
    );

    await client.query('COMMIT');
    res.status(201).json(product);
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
};

const update = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, product_type, purchase_price, sale_price, supplier_id,
            packages_per_box, eggs_per_package, unit, active } = req.body;

    const result = await db.query(
      `UPDATE products SET
         name             = COALESCE($1,  name),
         product_type     = COALESCE($2,  product_type),
         purchase_price   = COALESCE($3,  purchase_price),
         sale_price       = COALESCE($4,  sale_price),
         supplier_id      = COALESCE($5,  supplier_id),
         packages_per_box = COALESCE($6,  packages_per_box),
         eggs_per_package = COALESCE($7,  eggs_per_package),
         unit             = COALESCE($8,  unit),
         active           = COALESCE($9,  active),
         updated_at       = CURRENT_TIMESTAMP
       WHERE id = $10 RETURNING *`,
      [name, product_type, purchase_price, sale_price, supplier_id,
       packages_per_box, eggs_per_package, unit, active, id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Produto não encontrado.' });
    res.json(result.rows[0]);
  } catch (err) { next(err); }
};

const remove = async (req, res, next) => {
  try {
    await db.query('UPDATE products SET active = FALSE WHERE id = $1', [req.params.id]);
    res.json({ message: 'Produto desativado com sucesso.' });
  } catch (err) { next(err); }
};

module.exports = { getAll, getById, create, update, remove };
