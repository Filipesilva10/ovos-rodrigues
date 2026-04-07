const express = require('express')
const router = express.Router()
const ctrl = require('../controllers/financeiroController')

router.get('/contas-pagar', ctrl.listarContasPagar)
router.post('/contas-pagar', ctrl.criarContaPagar)
router.put('/contas-pagar/:id/pagar', ctrl.pagarConta)

router.get('/contas-receber', ctrl.listarContasReceber)
router.post('/contas-receber', ctrl.criarContaReceber)
router.put('/contas-receber/:id/receber', ctrl.receberConta)

router.get('/relatorios/vendas', ctrl.relatorioVendas)
router.get('/relatorios/lucro', ctrl.relatorioLucro)

module.exports = router
