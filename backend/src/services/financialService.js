const db = require('../config/database');

// ─── Contas a Pagar ───────────────────────────────────────────────────────────

async function getPayable(filters = {}) {
  const { status, start_date, end_date } = filters;

  // Auto-marcar vencidas
  await db.query(
    `UPDATE accounts_payable SET status='overdue'
     WHERE status='pending' AND due_date < CURRENT_DATE`
  );

  const where = [];
  const params = [];
  let i = 1;

  if (status)     { where.push(`ap.status = $${i++}`);     params.push(status); }
  if (start_date) { where.push(`ap.due_date >= $${i++}`);  params.push(start_date); }
  if (end_date)   { where.push(`ap.due_date <= $${i++}`);  params.push(end_date); }

  const whereStr = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const { rows } = await db.query(
    `SELECT ap.*, s.name AS supplier_name
     FROM accounts_payable ap
     LEFT JOIN suppliers s ON s.id = ap.supplier_id
     ${whereStr}
     ORDER BY ap.due_date ASC`,
    params
  );
  return rows;
}

async function createPayable(data) {
  const { supplier_id, description, value, due_date, notes } = data;
  if (!description || !value || !due_date) {
    throw Object.assign(new Error('Descrição, valor e vencimento são obrigatórios.'), { status: 400 });
  }
  const { rows } = await db.query(
    `INSERT INTO accounts_payable (supplier_id, description, value, due_date, notes)
     VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [supplier_id || null, description, value, due_date, notes || null]
  );
  return rows[0];
}

async function payPayable(id) {
  const { rows } = await db.query(
    `UPDATE accounts_payable
     SET status='paid', paid_date=CURRENT_DATE, updated_at=CURRENT_TIMESTAMP
     WHERE id=$1 RETURNING *`,
    [id]
  );
  if (!rows.length) throw Object.assign(new Error('Conta não encontrada.'), { status: 404 });
  return rows[0];
}

async function deletePayable(id) {
  await db.query("UPDATE accounts_payable SET status='cancelled' WHERE id=$1", [id]);
  return { message: 'Conta cancelada.' };
}

// ─── Contas a Receber ─────────────────────────────────────────────────────────

async function getReceivable(filters = {}) {
  const { status, start_date, end_date } = filters;

  await db.query(
    `UPDATE accounts_receivable SET status='overdue'
     WHERE status='pending' AND due_date < CURRENT_DATE`
  );

  const where = [];
  const params = [];
  let i = 1;

  if (status)     { where.push(`ar.status = $${i++}`);    params.push(status); }
  if (start_date) { where.push(`ar.due_date >= $${i++}`); params.push(start_date); }
  if (end_date)   { where.push(`ar.due_date <= $${i++}`); params.push(end_date); }

  const whereStr = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const { rows } = await db.query(
    `SELECT ar.*, c.name AS client_name
     FROM accounts_receivable ar
     LEFT JOIN clients c ON c.id = ar.client_id
     ${whereStr}
     ORDER BY ar.due_date ASC NULLS LAST`,
    params
  );
  return rows;
}

async function createReceivable(data) {
  const { client_id, description, value, due_date, notes } = data;
  if (!description || !value) {
    throw Object.assign(new Error('Descrição e valor são obrigatórios.'), { status: 400 });
  }
  const { rows } = await db.query(
    `INSERT INTO accounts_receivable (client_id, description, value, due_date, notes)
     VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [client_id || null, description, value, due_date || null, notes || null]
  );
  return rows[0];
}

async function receiveReceivable(id) {
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `UPDATE accounts_receivable
       SET status='received', received_date=CURRENT_DATE, updated_at=CURRENT_TIMESTAMP
       WHERE id=$1 RETURNING *`,
      [id]
    );
    if (!rows.length) throw Object.assign(new Error('Conta não encontrada.'), { status: 404 });
    const rec = rows[0];
    if (rec.client_id) {
      await client.query(
        'UPDATE clients SET current_balance=GREATEST(0,current_balance-$1) WHERE id=$2',
        [rec.value, rec.client_id]
      );
    }
    await client.query('COMMIT');
    return rec;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function deleteReceivable(id) {
  await db.query("UPDATE accounts_receivable SET status='cancelled' WHERE id=$1", [id]);
  return { message: 'Conta cancelada.' };
}

// ─── Despesas ─────────────────────────────────────────────────────────────────

async function getExpenses(filters = {}) {
  const { start_date, end_date, category } = filters;
  const where = [];
  const params = [];
  let i = 1;

  if (start_date) { where.push(`expense_date >= $${i++}`); params.push(start_date); }
  if (end_date)   { where.push(`expense_date <= $${i++}`); params.push(end_date); }
  if (category)   { where.push(`category = $${i++}`);      params.push(category); }

  const whereStr = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const { rows } = await db.query(
    `SELECT * FROM expenses ${whereStr} ORDER BY expense_date DESC`,
    params
  );
  return rows;
}

async function createExpense(data) {
  const { description, category, value, expense_date, notes } = data;
  if (!description || !value) {
    throw Object.assign(new Error('Descrição e valor obrigatórios.'), { status: 400 });
  }
  const { rows } = await db.query(
    `INSERT INTO expenses (description, category, value, expense_date, notes)
     VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [description, category || 'outros', value,
     expense_date || new Date().toISOString().slice(0,10), notes || null]
  );
  return rows[0];
}

async function deleteExpense(id) {
  await db.query('DELETE FROM expenses WHERE id=$1', [id]);
  return { message: 'Despesa removida.' };
}

// ─── Relatórios ───────────────────────────────────────────────────────────────

async function getSalesReport(filters = {}) {
  const sd = filters.start_date || new Date(new Date().setDate(1)).toISOString().slice(0,10);
  const ed = filters.end_date   || new Date().toISOString().slice(0,10);

  const [totals, byProduct, byPayment, daily] = await Promise.all([
    db.query(
      `SELECT COUNT(*)::int AS total_sales,
              COALESCE(SUM(total_value),0) AS revenue,
              COALESCE(SUM(discount),0)    AS total_discounts
       FROM sales WHERE sale_date BETWEEN $1 AND $2 AND status!='cancelled'`,
      [sd, ed]
    ),
    db.query(
      `SELECT p.name, SUM(si.quantity)::numeric AS qty_sold, SUM(si.total_price) AS revenue
       FROM sale_items si
       JOIN sales s ON s.id=si.sale_id
       JOIN products p ON p.id=si.product_id
       WHERE s.sale_date BETWEEN $1 AND $2 AND s.status!='cancelled'
       GROUP BY p.id, p.name ORDER BY revenue DESC`,
      [sd, ed]
    ),
    db.query(
      `SELECT payment_method, COUNT(*)::int AS count, SUM(total_value) AS total
       FROM sales WHERE sale_date BETWEEN $1 AND $2 AND status!='cancelled'
       GROUP BY payment_method ORDER BY total DESC`,
      [sd, ed]
    ),
    db.query(
      `SELECT sale_date::text, SUM(total_value) AS total, COUNT(*)::int AS count
       FROM sales WHERE sale_date BETWEEN $1 AND $2 AND status!='cancelled'
       GROUP BY sale_date ORDER BY sale_date`,
      [sd, ed]
    ),
  ]);

  return {
    period: { start_date: sd, end_date: ed },
    totals: totals.rows[0],
    by_product: byProduct.rows,
    by_payment_method: byPayment.rows,
    daily: daily.rows,
  };
}

async function getProfitReport(filters = {}) {
  const sd = filters.start_date || new Date(new Date().setDate(1)).toISOString().slice(0,10);
  const ed = filters.end_date   || new Date().toISOString().slice(0,10);

  const [products, summary, expensesTotal] = await Promise.all([
    db.query(
      `SELECT p.name,
              SUM(si.quantity)::numeric                         AS qty_sold,
              SUM(si.total_price)                               AS revenue,
              SUM(si.quantity * p.purchase_price)               AS cost,
              SUM(si.total_price-si.quantity*p.purchase_price)  AS profit
       FROM sale_items si
       JOIN sales s ON s.id=si.sale_id
       JOIN products p ON p.id=si.product_id
       WHERE s.sale_date BETWEEN $1 AND $2 AND s.status!='cancelled'
       GROUP BY p.id, p.name ORDER BY profit DESC`,
      [sd, ed]
    ),
    db.query(
      `SELECT COALESCE(SUM(total_value),0) AS revenue, COALESCE(SUM(subtotal),0) AS subtotal
       FROM sales WHERE sale_date BETWEEN $1 AND $2 AND status!='cancelled'`,
      [sd, ed]
    ),
    db.query(
      `SELECT COALESCE(SUM(value),0) AS total FROM expenses WHERE expense_date BETWEEN $1 AND $2`,
      [sd, ed]
    ),
  ]);

  const revenue     = parseFloat(summary.rows[0].revenue);
  const cogs        = products.rows.reduce((s,p) => s + parseFloat(p.cost || 0), 0);
  const expenses    = parseFloat(expensesTotal.rows[0].total);
  const grossProfit = revenue - cogs;
  const netProfit   = grossProfit - expenses;

  return {
    period: { start_date: sd, end_date: ed },
    revenue, cogs, gross_profit: grossProfit,
    expenses, net_profit: netProfit,
    products: products.rows,
  };
}

async function getCashFlow(filters = {}) {
  const sd = filters.start_date || new Date(new Date().setDate(1)).toISOString().slice(0,10);
  const ed = filters.end_date   || new Date().toISOString().slice(0,10);

  const [income, expenses, paid, received] = await Promise.all([
    db.query(
      `SELECT sale_date::text AS date, SUM(total_value) AS amount
       FROM sales WHERE sale_date BETWEEN $1 AND $2 AND status!='cancelled' AND payment_method!='fiado'
       GROUP BY sale_date ORDER BY sale_date`,
      [sd, ed]
    ),
    db.query(
      `SELECT expense_date::text AS date, SUM(value) AS amount
       FROM expenses WHERE expense_date BETWEEN $1 AND $2
       GROUP BY expense_date ORDER BY expense_date`,
      [sd, ed]
    ),
    db.query(
      `SELECT COALESCE(SUM(value),0) AS total FROM accounts_payable
       WHERE paid_date BETWEEN $1 AND $2 AND status='paid'`,
      [sd, ed]
    ),
    db.query(
      `SELECT COALESCE(SUM(value),0) AS total FROM accounts_receivable
       WHERE received_date BETWEEN $1 AND $2 AND status='received'`,
      [sd, ed]
    ),
  ]);

  return {
    period: { start_date: sd, end_date: ed },
    income: income.rows,
    expenses: expenses.rows,
    totals: {
      total_income:  income.rows.reduce((s,r) => s + parseFloat(r.amount),0),
      total_expenses: expenses.rows.reduce((s,r) => s + parseFloat(r.amount),0),
      total_paid:    parseFloat(paid.rows[0].total),
      total_received: parseFloat(received.rows[0].total),
    },
  };
}

module.exports = {
  getPayable, createPayable, payPayable, deletePayable,
  getReceivable, createReceivable, receiveReceivable, deleteReceivable,
  getExpenses, createExpense, deleteExpense,
  getSalesReport, getProfitReport, getCashFlow,
};
