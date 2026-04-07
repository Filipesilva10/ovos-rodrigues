const express = require('express')
const router = express.Router()

router.use('/fornecedores', require('./fornecedores'))
router.use('/clientes', require('./clientes'))
router.use('/produtos', require('./produtos'))
router.use('/estoque', require('./estoque'))
router.use('/vendas', require('./vendas'))
router.use('/financeiro', require('./financeiro'))
router.use('/dashboard', require('./dashboard'))

module.exports = router
