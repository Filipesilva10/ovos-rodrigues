const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/stockController');

router.get('/',           ctrl.getAll);          // todos os produtos com estoque
router.get('/:productId', ctrl.getByProduct);    // estoque de um produto
router.post('/entry',     ctrl.addEntry);         // entrada de estoque (compra)
router.post('/move',      ctrl.moveStock);        // mover entre localizações
router.get('/entries/list', ctrl.getEntries);     // histórico de entradas

module.exports = router;
