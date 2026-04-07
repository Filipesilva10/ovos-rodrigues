const db = require('../config/database');

const getAll = async (req, res, next) => {
  try {
    const result = await db.query(
      'SELECT * FROM clients WHERE active = TRUE ORDER BY name'
    );
    res.json(result.rows);
  } catch (err) { next(err); }
};

const getById = async (req, res, next) => {
  try {
    const result = await db.query('SELECT * FROM clients WHERE id = $1', [req.params.id]);
    if (!result.rows.length) return res.status(404).json({ error: 'Cliente não encontrado.' });
    res.json(result.rows[0]);
  } catch (err) { next(err); }
};

const create = async (req, res, next) => {
  try {
    const { name, phone, address, credit_limit, notes } = req.body;
    if (!name) return res.status(400).json({ error: 'Nome é obrigatório.' });

    const result = await db.query(
      `INSERT INTO clients (name, phone, address, credit_limit, notes)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [name, phone || null, address || null, credit_limit || 0, notes || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { next(err); }
};

const update = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, phone, address, credit_limit, notes, active } = req.body;

    const result = await db.query(
      `UPDATE clients SET
         name          = COALESCE($1, name),
         phone         = COALESCE($2, phone),
         address       = COALESCE($3, address),
         credit_limit  = COALESCE($4, credit_limit),
         notes         = COALESCE($5, notes),
         active        = COALESCE($6, active),
         updated_at    = CURRENT_TIMESTAMP
       WHERE id = $7 RETURNING *`,
      [name, phone, address, credit_limit, notes, active, id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Cliente não encontrado.' });
    res.json(result.rows[0]);
  } catch (err) { next(err); }
};

const remove = async (req, res, next) => {
  try {
    await db.query('UPDATE clients SET active = FALSE WHERE id = $1', [req.params.id]);
    res.json({ message: 'Cliente desativado com sucesso.' });
  } catch (err) { next(err); }
};

module.exports = { getAll, getById, create, update, remove };
