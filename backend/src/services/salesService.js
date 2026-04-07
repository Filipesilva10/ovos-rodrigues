const db = require('../config/database');

async function getAll(filters = {}) {
  const { start_date, end_date, client_id } = filters;
  const where = [`s.status != 'cancelled'`];
  const params = [];
  let i = 1;

  if (start_date) { where.push(`s.sale_date >= $${i++}`); params.push(start_date); }
  if (end_date)   { where.push(`s.sale_date <= $${i++}`); params.push(end_date); }
  if (client_id)  { where.push(`s.client_id = $${i++}`);  params.push(client_id); }

  const { rows } = await db.query(
    `SELECT s.*, c.name AS client_name
     FROM sales s
     LEFT JOIN clients c ON c.id = s.client_id
     WHERE ${where.join(' AND ')}
     ORDER BY s.sale_date DESC, s.created_at DESC`,
    params
  );
  return rows;
}

async function getById(id) {
  const { rows: sale } = await db.query(
    `SELECT s.*, c.name AS client_name, c.phone AS client_phone
     FROM sales s LEFT JOIN clients c ON c.id = s.client_id
     WHERE s.id = $1`,
    [id]
  );
  if (!sale.length) return null;

  const { rows: items } = await db.query(
    `SELECT si.*, p.name AS product_name, p.product_type
     FROM sale_items si
     LEFT JOIN products p ON p.id = si.product_id
     WHERE si.sale_id = $1`,
    [id]
  );
  return { ...sale[0], items };
}

async function create(data) {
  const { client_id, sale_date, items, payment_method, discount, notes } = data;

  if (!items?.length) throw Object.assign(new Error('Venda precisa de pelo menos 1 item.'), { status: 400 });
  if (items.some(it => !it.product_id)) throw Object.assign(new Error('Todos os itens precisam de produto.'), { status: 400 });

  // Verificar estoque antes de iniciar transação
  for (const item of items) {
    const col = { new:'qty_new', old:'qty_old', counter:'qty_counter' }[item.stock_source || 'counter'];
    const { rows } = await db.query(
      `SELECT ${col} AS avail, name FROM stock JOIN products p ON p.id=stock.product_id WHERE stock.product_id=$1`,
      [item.product_id]
    );
    if (!rows.length || parseFloat(rows[0].avail) < parseFloat(item.quantity)) {
      throw Object.assign(
        new Error(`Estoque insuficiente para ${rows[0]?.name || 'produto'} no local: ${item.stock_source || 'counter'}`),
        { status: 400 }
      );
    }
  }

  const subtotal = items.reduce((s, it) => s + parseFloat(it.quantity) * parseFloat(it.unit_price), 0);
  const discountVal = parseFloat(discount) || 0;
  const total = subtotal - discountVal;
  const date = sale_date || new Date().toISOString().slice(0, 10);

  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    const { rows: saleRows } = await client.query(
      `INSERT INTO sales (client_id, sale_date, subtotal, discount, total_value, payment_method, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [client_id || null, date, subtotal, discountVal, total, payment_method || 'dinheiro', notes || null]
    );
    const sale = saleRows[0];

    for (const item of items) {
      const source = item.stock_source || 'counter';
      const total_price = parseFloat(item.quantity) * parseFloat(item.unit_price);

      await client.query(
        `INSERT INTO sale_items (sale_id, product_id, quantity, unit, unit_price, total_price, stock_source)
         VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [sale.id, item.product_id, item.quantity, item.unit, item.unit_price, total_price, source]
      );

      const col = { new:'qty_new', old:'qty_old', counter:'qty_counter' }[source];
      await client.query(
        `UPDATE stock SET ${col} = ${col} - $1, updated_at = CURRENT_TIMESTAMP WHERE product_id = $2`,
        [item.quantity, item.product_id]
      );

      await client.query(
        `INSERT INTO stock_movements (product_id, from_location, to_location, quantity, movement_date, reason)
         VALUES ($1,$2,'sold',$3,$4,$5)`,
        [item.product_id, source, item.quantity, date, `Venda #${sale.id}`]
      );
    }

    if (payment_method === 'fiado' && client_id) {
      const { rows: cl } = await client.query('SELECT name FROM clients WHERE id=$1', [client_id]);
      await client.query(
        `INSERT INTO accounts_receivable (client_id, description, value, due_date, sale_id)
         VALUES ($1,$2,$3,$4,$5)`,
        [client_id, `Fiado - Venda #${sale.id} (${cl[0]?.name})`, total, date, sale.id]
      );
      await client.query(
        'UPDATE clients SET current_balance = current_balance + $1 WHERE id = $2',
        [total, client_id]
      );
    }

    await client.query('COMMIT');
    return sale;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function cancel(id) {
  const sale = await db.query('SELECT * FROM sales WHERE id=$1', [id]);
  if (!sale.rows.length) throw Object.assign(new Error('Venda não encontrada.'), { status: 404 });
  if (sale.rows[0].status === 'cancelled') throw Object.assign(new Error('Já cancelada.'), { status: 400 });

  const items = await db.query('SELECT * FROM sale_items WHERE sale_id=$1', [id]);
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    for (const item of items.rows) {
      const col = { new:'qty_new', old:'qty_old', counter:'qty_counter' }[item.stock_source];
      await client.query(
        `UPDATE stock SET ${col} = ${col} + $1, updated_at = CURRENT_TIMESTAMP WHERE product_id = $2`,
        [item.quantity, item.product_id]
      );
    }

    await client.query("UPDATE sales SET status='cancelled' WHERE id=$1", [id]);
    await client.query("UPDATE accounts_receivable SET status='cancelled' WHERE sale_id=$1", [id]);

    // Desfazer saldo do cliente se era fiado
    const { rows: s } = await client.query('SELECT * FROM sales WHERE id=$1', [id]);
    if (s[0]?.payment_method === 'fiado' && s[0]?.client_id) {
      await client.query(
        'UPDATE clients SET current_balance = GREATEST(0, current_balance - $1) WHERE id=$2',
        [s[0].total_value, s[0].client_id]
      );
    }

    await client.query('COMMIT');
    return { message: 'Venda cancelada. Estoque estornado.' };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { getAll, getById, create, cancel };
