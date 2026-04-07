const express = require('express')
const router = express.Router()
const ctrl = require('../controllers/vendasController')

router.get('/', ctrl.listar)
router.get('/:id', ctrl.buscar)
router.post('/', ctrl.criar)
router.put('/:id/pagar', ctrl.pagar)

module.exports = router
