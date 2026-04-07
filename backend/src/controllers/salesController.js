const salesService = require('../services/salesService');

const getAll = async (req, res, next) => { try { res.json(await salesService.getAll(req.query));  } catch(e){next(e);} };
const cancel = async (req, res, next) => { try { res.json(await salesService.cancel(req.params.id)); } catch(e){next(e);} };

const getById = async (req, res, next) => {
  try {
    const sale = await salesService.getById(req.params.id);
    if (!sale) return res.status(404).json({ error: 'Venda não encontrada.' });
    res.json(sale);
  } catch(e) { next(e); }
};

const create = async (req, res, next) => {
  try { res.status(201).json(await salesService.create(req.body)); }
  catch(e) { next(e); }
};

module.exports = { getAll, getById, create, cancel };
