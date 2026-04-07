const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/financialController');

// Contas a Pagar
router.get('/payable',         ctrl.getPayable);
router.post('/payable',        ctrl.createPayable);
router.put('/payable/:id/pay', ctrl.payPayable);
router.delete('/payable/:id',  ctrl.deletePayable);

// Contas a Receber
router.get('/receivable',              ctrl.getReceivable);
router.post('/receivable',             ctrl.createReceivable);
router.put('/receivable/:id/receive',  ctrl.receiveReceivable);
router.delete('/receivable/:id',       ctrl.deleteReceivable);

// Despesas
router.get('/expenses',      ctrl.getExpenses);
router.post('/expenses',     ctrl.createExpense);
router.delete('/expenses/:id', ctrl.deleteExpense);

// Relatórios
router.get('/report/sales',  ctrl.salesReport);
router.get('/report/profit', ctrl.profitReport);
router.get('/report/cashflow', ctrl.cashFlow);

module.exports = router;
