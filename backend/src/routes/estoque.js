const express = require('express')
const router = express.Router()
const ctrl = require('../controllers/estoqueController')

router.get('/', ctrl.listar)
router.post('/entrada', ctrl.entrada)
router.post('/movimentar', ctrl.movimentar)
router.get('/historico/movimentacoes', ctrl.historicoMovimentacoes)
router.get('/historico/entradas', ctrl.historicoEntradas)

module.exports = router
