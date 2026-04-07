const db = require('../config/database');

const getAll = async (req, res, next) => {
  try {
    const result = await db.query(
      'SELECT * FROM suppliers WHERE active = TRUE ORDER BY name'
    );
    res.json(result.rows);
  } catch (err) { next(err); }
};

const getById = async (req, res, next) => {
  try {
    const result = await db.query('SELECT * FROM suppliers WHERE id = $1', [req.params.id]);
    if (!result.rows.length) return res.status(404).json({ error: 'Fornecedor não encontrado.' });
    res.json(result.rows[0]);
  } catch (err) { next(err); }
};

const create = async (req, res, next) => {
  try {
    const { name, phone, city, notes } = req.body;
    if (!name) return res.status(400).json({ error: 'Nome é obrigatório.' });

    const result = await db.query(
      'INSERT INTO suppliers (name, phone, city, notes) VALUES ($1,$2,$3,$4) RETURNING *',
      [name, phone || null, city || null, notes || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { next(err); }
};

const update = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, phone, city, notes, active } = req.body;

    const result = await db.query(
      `UPDATE suppliers SET
         name    = COALESCE($1, name),
         phone   = COALESCE($2, phone),
         city    = COALESCE($3, city),
         notes   = COALESCE($4, notes),
         active  = COALESCE($5, active),
         updated_at = CURRENT_TIMESTAMP
       WHERE id = $6 RETURNING *`,
      [name, phone, city, notes, active, id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Fornecedor não encontrado.' });
    res.json(result.rows[0]);
  } catch (err) { next(err); }
};

const remove = async (req, res, next) => {
  try {
    await db.query('UPDATE suppliers SET active = FALSE WHERE id = $1', [req.params.id]);
    res.json({ message: 'Fornecedor desativado com sucesso.' });
  } catch (err) { next(err); }
};

module.exports = { getAll, getById, create, update, remove };
