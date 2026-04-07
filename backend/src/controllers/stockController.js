const stockService = require('../services/stockService');

const getAll       = async (req, res, next) => { try { res.json(await stockService.getAllStock());                     } catch(e){next(e);} };
const getByProduct = async (req, res, next) => { try { const d = await stockService.getByProduct(req.params.productId); if(!d) return res.status(404).json({error:'Produto não encontrado.'}); res.json(d); } catch(e){next(e);} };
const getEntries   = async (req, res, next) => { try { res.json(await stockService.getEntries(req.query));            } catch(e){next(e);} };

const addEntry = async (req, res, next) => {
  try { res.status(201).json(await stockService.addEntry(req.body)); }
  catch(e) { next(e); }
};

const moveStock = async (req, res, next) => {
  try { res.json(await stockService.moveStock(req.body)); }
  catch(e) { next(e); }
};

module.exports = { getAll, getByProduct, addEntry, moveStock, getEntries };
