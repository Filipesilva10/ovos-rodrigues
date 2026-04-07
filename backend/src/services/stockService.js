const db = require('../config/database');

// ─── Consultas ────────────────────────────────────────────────────────────────

async function getAllStock() {
  const { rows } = await db.query(
    `SELECT
       p.id, p.name, p.product_type, p.unit,
       p.purchase_price, p.sale_price,
       p.packages_per_box, p.eggs_per_package,
       COALESCE(s.qty_new,     0) AS qty_new,
       COALESCE(s.qty_old,     0) AS qty_old,
       COALESCE(s.qty_counter, 0) AS qty_counter,
       COALESCE(s.qty_new + s.qty_old + s.qty_counter, 0) AS qty_total,
       s.updated_at AS stock_updated_at
     FROM products p
     LEFT JOIN stock s ON s.product_id = p.id
     WHERE p.active = TRUE
     ORDER BY p.product_type, p.name`
  );
  return rows;
}

async function getByProduct(productId) {
  const { rows } = await db.query(
    `SELECT
       p.id, p.name, p.product_type, p.unit,
       p.packages_per_box, p.eggs_per_package,
       COALESCE(s.qty_new,     0) AS qty_new,
       COALESCE(s.qty_old,     0) AS qty_old,
       COALESCE(s.qty_counter, 0) AS qty_counter
     FROM products p
     LEFT JOIN stock s ON s.product_id = p.id
     WHERE p.id = $1`,
    [productId]
  );
  return rows[0] || null;
}

async function getEntries(filters = {}) {
  const { start_date, end_date, supplier_id } = filters;
  const where = [];
  const params = [];
  let i = 1;

  if (start_date)  { where.push(`e.entry_date >= $${i++}`); params.push(start_date); }
  if (end_date)    { where.push(`e.entry_date <= $${i++}`); params.push(end_date); }
  if (supplier_id) { where.push(`e.supplier_id = $${i++}`); params.push(supplier_id); }

  const whereStr = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const { rows } = await db.query(
    `SELECT e.*, p.name AS product_name, s.name AS supplier_name
     FROM stock_entries e
     LEFT JOIN products p  ON p.id = e.product_id
     LEFT JOIN suppliers s ON s.id = e.supplier_id
     ${whereStr}
     ORDER BY e.entry_date DESC, e.created_at DESC`,
    params
  );
  return rows;
}

// ─── Mutações ─────────────────────────────────────────────────────────────────

async function addEntry(data) {
  const { supplier_id, product_id, quantity, unit, purchase_price, entry_date, destination, notes } = data;

  if (!product_id)         throw Object.assign(new Error('Produto obrigatório.'),         { status: 400 });
  if (!quantity || quantity <= 0) throw Object.assign(new Error('Quantidade inválida.'),  { status: 400 });

  const total_value = (parseFloat(purchase_price) || 0) * parseFloat(quantity);
  const dest = destination || 'new';
  const date = entry_date || new Date().toISOString().slice(0, 10);

  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    const { rows } = await client.query(
      `INSERT INTO stock_entries
         (supplier_id, product_id, quantity, unit, purchase_price, total_value, entry_date, destination, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [supplier_id || null, product_id, quantity, unit || 'caixa',
       purchase_price || 0, total_value, date, dest, notes || null]
    );
    const entry = rows[0];

    // Atualizar saldo do estoque
    const col = { new: 'qty_new', old: 'qty_old', counter: 'qty_counter' }[dest] || 'qty_new';
    await client.query(
      `INSERT INTO stock (product_id, ${col})
       VALUES ($1, $2)
       ON CONFLICT (product_id) DO UPDATE
         SET ${col}      = stock.${col} + EXCLUDED.${col},
             updated_at  = CURRENT_TIMESTAMP`,
      [product_id, quantity]
    );

    await client.query(
      `INSERT INTO stock_movements (product_id, from_location, to_location, quantity, movement_date, reason)
       VALUES ($1,'entry',$2,$3,$4,'Entrada - Compra')`,
      [product_id, dest, quantity, date]
    );

    // Gerar conta a pagar automaticamente
    if (total_value > 0 && supplier_id) {
      const { rows: sp } = await client.query('SELECT name FROM suppliers WHERE id=$1', [supplier_id]);
      const spName = sp[0]?.name || 'Fornecedor';
      await client.query(
        `INSERT INTO accounts_payable (supplier_id, description, value, due_date, stock_entry_id)
         VALUES ($1,$2,$3,$4,$5)`,
        [supplier_id, `Compra de ${quantity} ${unit || 'caixas'} (${spName})`, total_value, date, entry.id]
      );
    }

    await client.query('COMMIT');
    return entry;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function moveStock(data) {
  const { product_id, from_location, to_location, quantity, notes } = data;

  if (!product_id || !from_location || !to_location || !quantity) {
    throw Object.assign(new Error('Campos obrigatórios faltando.'), { status: 400 });
  }
  if (from_location === to_location) {
    throw Object.assign(new Error('Origem e destino são iguais.'), { status: 400 });
  }

  const colFrom = { new: 'qty_new', old: 'qty_old', counter: 'qty_counter' }[from_location];
  if (!colFrom) throw Object.assign(new Error('Localização de origem inválida.'), { status: 400 });

  const client = await db.pool.connect();
  try {
    const { rows } = await client.query(
      `SELECT ${colFrom} AS available FROM stock WHERE product_id = $1`, [product_id]
    );
    if (!rows.length || parseFloat(rows[0].available) < parseFloat(quantity)) {
      throw Object.assign(new Error(`Saldo insuficiente em ${from_location}. Disponível: ${rows[0]?.available ?? 0}`), { status: 400 });
    }

    await client.query('BEGIN');

    const colTo = { new: 'qty_new', old: 'qty_old', counter: 'qty_counter' }[to_location];
    await client.query(
      `UPDATE stock
       SET ${colFrom} = ${colFrom} - $1,
           ${colTo}   = ${colTo}   + $1,
           updated_at = CURRENT_TIMESTAMP
       WHERE product_id = $2`,
      [quantity, product_id]
    );

    await client.query(
      `INSERT INTO stock_movements (product_id, from_location, to_location, quantity, reason, notes)
       VALUES ($1,$2,$3,$4,'Movimentação manual',$5)`,
      [product_id, from_location, to_location, quantity, notes || null]
    );

    await client.query('COMMIT');
    return { message: 'Movimentação realizada.' };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { getAllStock, getByProduct, getEntries, addEntry, moveStock };
